const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const USERNAME_REGEX = /^[A-Za-z0-9_]{3,30}$/;

export function trimOrEmpty(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function isValidEmail(email) {
  return typeof email === "string" && EMAIL_REGEX.test(email);
}

export function isValidUsername(username) {
  return typeof username === "string" && USERNAME_REGEX.test(username);
}

export function parseIntOrNull(value) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function defaultImageForCategory(categoryName) {
  const key = (categoryName || "").toLowerCase();
  if (key.includes("politics")) return "images/samples/politics.svg";
  if (key.includes("tech")) return "images/samples/technology.svg";
  if (key.includes("sport")) return "images/samples/sports.svg";
  if (key.includes("business")) return "images/samples/business.svg";
  if (key.includes("science") || key.includes("education")) return "images/samples/science.svg";
  return "images/samples/default_news.svg";
}

export function serializeArticle(article) {
  return {
    newsId: article.newsId,
    title: article.title,
    content: article.content,
    authorId: article.authorId,
    authorName: article.author?.name ?? "",
    authorUsername: article.author?.username ?? "",
    categoryId: article.categoryId,
    categoryName: article.category?.categoryName ?? "",
    image: article.image || "images/samples/default_news.svg",
    date: article.date instanceof Date ? article.date.toISOString() : article.date,
    status: article.status,
    commentCount: article._count?.comments ?? 0,
  };
}
