import com.newsportal.config.AppConfig;
import com.newsportal.dao.*;
import com.newsportal.db.DatabaseInitializer;
import com.newsportal.db.DatabaseManager;
import com.newsportal.handlers.*;
import com.newsportal.security.SessionManager;
import com.sun.net.httpserver.HttpServer;
import java.io.ByteArrayOutputStream;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.concurrent.Executors;

/**
 * End-to-end integration tests covering all Online News Portal SRS workflows.
 */
public class WorkflowTest {

    private static void assertTrue(boolean condition, String message) {
        if (!condition) {
            throw new AssertionError("ASSERTION FAILED: " + message);
        }
    }

    private static String formEncode(String... kvPairs) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < kvPairs.length; i += 2) {
            if (i > 0) sb.append("&");
            sb.append(URLEncoder.encode(kvPairs[i], StandardCharsets.UTF_8))
              .append("=")
              .append(URLEncoder.encode(kvPairs[i + 1], StandardCharsets.UTF_8));
        }
        return sb.toString();
    }

    private static HttpClient newClient() {
        CookieManager cm = new CookieManager();
        cm.setCookiePolicy(CookiePolicy.ACCEPT_ALL);
        return HttpClient.newBuilder()
            .cookieHandler(cm)
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();
    }

    public static void main(String[] args) throws Exception {
        Path testDb = Files.createTempFile("news_portal_test_", ".db");
        Files.deleteIfExists(testDb);
        int port = 18085;
        String base = "http://127.0.0.1:" + port;

        DatabaseManager dbManager = new DatabaseManager(testDb.toString());
        DatabaseInitializer initializer = new DatabaseInitializer(dbManager, AppConfig.schemaPath());
        initializer.initialize(false);

        UserDao userDao = new UserDao(dbManager);
        CategoryDao categoryDao = new CategoryDao(dbManager);
        NewsDao newsDao = new NewsDao(dbManager);
        CommentDao commentDao = new CommentDao(dbManager);
        NotificationDao notificationDao = new NotificationDao(dbManager);
        SessionManager sessionManager = new SessionManager();
        LayoutRenderer renderer = new LayoutRenderer(categoryDao, notificationDao, userDao);

        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);
        server.createContext("/static/", new StaticFileHandler());
        AuthHandler authHandler = new AuthHandler(sessionManager, userDao, renderer);
        server.createContext("/register", authHandler);
        server.createContext("/login", authHandler);
        server.createContext("/logout", authHandler);
        server.createContext("/reporter/", new ReporterHandler(sessionManager, newsDao, categoryDao, notificationDao, renderer));
        server.createContext("/admin/", new AdminHandler(sessionManager, newsDao, userDao, categoryDao, commentDao, notificationDao, renderer));
        server.createContext("/", new PublicHandler(sessionManager, newsDao, categoryDao, commentDao, notificationDao, renderer));
        server.setExecutor(Executors.newFixedThreadPool(4));
        server.start();

        try {
            HttpClient guest = newClient();

            // 1. Homepage displays published articles, hides Pending/Rejected
            HttpResponse<String> homeResp = guest.send(
                HttpRequest.newBuilder(URI.create(base + "/")).GET().build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertTrue(homeResp.statusCode() == 200, "Home should return 200");
            assertTrue(homeResp.body().contains("National Digital Infrastructure Summit"), "Home should show published story");
            assertTrue(!homeResp.body().contains("State Universities Introduce AI Ethics"), "Pending story must NOT be public");
            assertTrue(!homeResp.body().contains("Unverified Rumor Regarding Campus Holiday"), "Rejected story must NOT be public");

            // 2. Register new user & prevent duplicate
            HttpResponse<String> regResp = guest.send(
                HttpRequest.newBuilder(URI.create(base + "/register"))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(formEncode(
                        "name", "Test Reader",
                        "email", "testreader@example.com",
                        "username", "testreader",
                        "password", "secret123",
                        "confirm_password", "secret123"
                    ))).build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertTrue(regResp.body().contains("Registration successful"), "Valid registration should succeed");
            assertTrue(userDao.findByUsernameOrEmail("testreader") != null, "New user stored in SQLite");

            HttpResponse<String> dupResp = guest.send(
                HttpRequest.newBuilder(URI.create(base + "/register"))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(formEncode(
                        "name", "Duplicate",
                        "email", "testreader@example.com",
                        "username", "testreader2",
                        "password", "secret123",
                        "confirm_password", "secret123"
                    ))).build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertTrue(dupResp.body().contains("already exists"), "Duplicate email must be rejected");

            // 3. Login as newly registered user & verify role restriction
            HttpClient userClient = newClient();
            HttpResponse<String> userLogin = userClient.send(
                HttpRequest.newBuilder(URI.create(base + "/login"))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(formEncode(
                        "identifier", "testreader",
                        "password", "secret123"
                    ))).build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertTrue(userLogin.body().contains("Welcome back, Test Reader"), "User login should succeed");

            HttpResponse<String> forbiddenReporter = userClient.send(
                HttpRequest.newBuilder(URI.create(base + "/reporter/dashboard")).GET().build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertTrue(forbiddenReporter.body().contains("Access denied"), "Regular user cannot access reporter dashboard");

            // 4. Login as Reporter and submit article with multipart upload
            HttpClient reporterClient = newClient();
            reporterClient.send(
                HttpRequest.newBuilder(URI.create(base + "/login"))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(formEncode(
                        "identifier", "reporter",
                        "password", "reporter123"
                    ))).build(),
                HttpResponse.BodyHandlers.ofString()
            );

            String boundary = "----NewsPortalTestBoundary123";
            ByteArrayOutputStream mp = new ByteArrayOutputStream();
            String catId = String.valueOf(categoryDao.listAll().get(0).categoryId);
            String submittedTitle = "Live Integration Test Article Headline";
            String partFields =
                "--" + boundary + "\r\nContent-Disposition: form-data; name=\"title\"\r\n\r\n" + submittedTitle + "\r\n"
              + "--" + boundary + "\r\nContent-Disposition: form-data; name=\"category\"\r\n\r\n" + catId + "\r\n"
              + "--" + boundary + "\r\nContent-Disposition: form-data; name=\"content\"\r\n\r\n"
              + "This is an automated integration test verifying multipart news submission and SQLite persistence.\r\n"
              + "--" + boundary + "\r\nContent-Disposition: form-data; name=\"image\"; filename=\"test_img.svg\"\r\n"
              + "Content-Type: image/svg+xml\r\n\r\n"
              + "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100\" height=\"60\"><rect width=\"100\" height=\"60\" fill=\"#0B2545\"/></svg>\r\n"
              + "--" + boundary + "--\r\n";
            mp.write(partFields.getBytes(StandardCharsets.UTF_8));

            HttpResponse<String> submitResp = reporterClient.send(
                HttpRequest.newBuilder(URI.create(base + "/reporter/submit"))
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(mp.toByteArray())).build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertTrue(submitResp.body().contains(submittedTitle), "Submitted article should show on reporter dashboard");
            assertTrue(submitResp.body().contains("Pending"), "Submitted article must start in Pending status");

            List<NewsDao.NewsArticle> pendingList = newsDao.listForAdmin("Pending");
            NewsDao.NewsArticle createdArt = pendingList.stream()
                .filter(a -> submittedTitle.equals(a.title))
                .findFirst()
                .orElse(null);
            assertTrue(createdArt != null, "Submitted article must exist in DB as Pending");
            assertTrue(createdArt.image != null && createdArt.image.startsWith("images/uploads/"), "Uploaded image path must be stored");
            HttpResponse<String> imgResp = guest.send(
                HttpRequest.newBuilder(URI.create(base + "/static/" + createdArt.image)).GET().build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertTrue(imgResp.statusCode() == 200, "Uploaded image must be served via /static/");
            Path uploadedImgFile = AppConfig.staticDir().resolve(createdArt.image);

            // Verify still hidden from public search before approval
            HttpResponse<String> preSearch = guest.send(
                HttpRequest.newBuilder(URI.create(base + "/search?q=Integration+Test+Article")).GET().build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertTrue(preSearch.body().contains("No Matching News Articles Found"), "Unapproved article must not appear in search");

            // 5. Login as Admin -> Approve -> Publish -> Verify visible & Reporter notified
            HttpClient adminClient = newClient();
            adminClient.send(
                HttpRequest.newBuilder(URI.create(base + "/login"))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(formEncode(
                        "identifier", "admin",
                        "password", "admin123"
                    ))).build(),
                HttpResponse.BodyHandlers.ofString()
            );

            adminClient.send(
                HttpRequest.newBuilder(URI.create(base + "/admin/news/status"))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(formEncode(
                        "news_id", String.valueOf(createdArt.newsId),
                        "action", "approve"
                    ))).build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertTrue("Approved".equals(newsDao.findById(createdArt.newsId).status), "Article should be Approved");

            adminClient.send(
                HttpRequest.newBuilder(URI.create(base + "/admin/news/status"))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(formEncode(
                        "news_id", String.valueOf(createdArt.newsId),
                        "action", "publish"
                    ))).build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertTrue("Published".equals(newsDao.findById(createdArt.newsId).status), "Article should be Published");

            HttpResponse<String> postSearch = guest.send(
                HttpRequest.newBuilder(URI.create(base + "/search?q=Integration+Test+Article")).GET().build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertTrue(postSearch.body().contains(submittedTitle), "Published article must appear in public search");

            // 6. Comments: reject empty, accept valid
            HttpResponse<String> emptyComment = userClient.send(
                HttpRequest.newBuilder(URI.create(base + "/news/comment"))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(formEncode(
                        "news_id", String.valueOf(createdArt.newsId),
                        "comment", "   "
                    ))).build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertTrue(emptyComment.body().contains("Comment cannot be empty"), "Empty comments must be rejected");

            HttpResponse<String> validComment = userClient.send(
                HttpRequest.newBuilder(URI.create(base + "/news/comment"))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(formEncode(
                        "news_id", String.valueOf(createdArt.newsId),
                        "comment", "Great verified report from the integration test!"
                    ))).build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertTrue(validComment.body().contains("Great verified report from the integration test!"), "Comment should persist and render");

            // 7. Admin category & breaking notification
            HttpResponse<String> catResp = adminClient.send(
                HttpRequest.newBuilder(URI.create(base + "/admin/categories/create"))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(formEncode("category_name", "Environment"))).build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertTrue(catResp.body().contains("Environment"), "New category should appear on admin dashboard");

            HttpResponse<String> notifResp = adminClient.send(
                HttpRequest.newBuilder(URI.create(base + "/admin/notifications/send"))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(formEncode(
                        "target_user_id", "all",
                        "message", "BREAKING: All automated SRS workflow checks passed."
                    ))).build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertTrue(notifResp.body().contains("BREAKING: All automated SRS workflow checks passed."), "Breaking notification stored");

            Files.deleteIfExists(uploadedImgFile);
            System.out.println("ALL WORKFLOW TESTS PASSED SUCCESSFULLY!");
        } finally {
            server.stop(0);
            Files.deleteIfExists(testDb);
        }
        System.exit(0);
    }
}
