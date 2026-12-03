import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireRole } from "../middleware/auth.js";
import { hashPassword } from "../utils/password.js";
import {
  isValidEmail,
  isValidUsername,
  parseIntOrNull,
  serializeArticle,
  trimOrEmpty,
} from "../utils/validators.js";

const router = Router();
router.use(requireRole("admin"));

const VALID_ROLES = new Set(["user", "reporter", "admin"]);
const VALID_STATUSES = new Set(["Pending", "Approved", "Published", "Rejected"]);
const STATUS_SORT_ORDER = { Pending: 1, Approved: 2, Published: 3, Rejected: 4 };

router.get("/dashboard", async (req, res, next) => {
  try {
    const statusFilter = trimOrEmpty(req.query.status);
    const newsWhere = VALID_STATUSES.has(statusFilter) ? { status: statusFilter } : {};

    const [
      totalUsers,
      totalArticles,
      pendingArticles,
      approvedArticles,
      publishedArticles,
      rejectedArticles,
      totalCategories,
      totalComments,
      rawArticles,
      users,
      categories,
      comments,
      notifications,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.news.count(),
      prisma.news.count({ where: { status: "Pending" } }),
      prisma.news.count({ where: { status: "Approved" } }),
      prisma.news.count({ where: { status: "Published" } }),
      prisma.news.count({ where: { status: "Rejected" } }),
      prisma.category.count(),
      prisma.comment.count(),
      prisma.news.findMany({
        where: newsWhere,
        orderBy: [{ date: "desc" }, { newsId: "desc" }],
        include: {
          author: { select: { name: true, username: true } },
          category: { select: { categoryName: true } },
          _count: { select: { comments: true } },
        },
      }),
      prisma.user.findMany({
        orderBy: { userId: "asc" },
        select: {
          userId: true,
          name: true,
          email: true,
          username: true,
          role: true,
          _count: { select: { news: true } },
        },
      }),
      prisma.category.findMany({
        orderBy: { categoryName: "asc" },
        include: { _count: { select: { news: true } } },
      }),
      prisma.comment.findMany({
        orderBy: [{ date: "desc" }, { commentId: "desc" }],
        include: {
          user: { select: { name: true, username: true, role: true } },
          news: { select: { title: true } },
        },
      }),
      prisma.notification.findMany({
        orderBy: [{ date: "desc" }, { notificationId: "desc" }],
        take: 30,
        include: {
          user: { select: { name: true, username: true } },
        },
      }),
    ]);

    const sortedArticles = [...rawArticles].sort((a, b) => {
      const orderDiff = (STATUS_SORT_ORDER[a.status] ?? 9) - (STATUS_SORT_ORDER[b.status] ?? 9);
      if (orderDiff !== 0) return orderDiff;
      const dateDiff = b.date.getTime() - a.date.getTime();
      if (dateDiff !== 0) return dateDiff;
      return b.newsId - a.newsId;
    });

    return res.json({
      stats: {
        totalUsers,
        totalArticles,
        pendingArticles,
        approvedArticles,
        publishedArticles,
        rejectedArticles,
        totalCategories,
        totalComments,
      },
      articles: sortedArticles.map(serializeArticle),
      users: users.map((u) => ({
        userId: u.userId,
        name: u.name,
        email: u.email,
        username: u.username,
        role: u.role,
        articleCount: u._count.news,
      })),
      categories: categories.map((c) => ({
        categoryId: c.categoryId,
        categoryName: c.categoryName,
        articleCount: c._count.news,
      })),
      comments: comments.map((cm) => ({
        commentId: cm.commentId,
        userId: cm.userId,
        newsId: cm.newsId,
        comment: cm.comment,
        date: cm.date.toISOString(),
        commenterName: cm.user.name,
        commenterUsername: cm.user.username,
        commenterRole: cm.user.role,
        newsTitle: cm.news.title,
      })),
      notifications: notifications.map((nt) => ({
        notificationId: nt.notificationId,
        userId: nt.userId,
        message: nt.message,
        date: nt.date.toISOString(),
        status: nt.status,
        targetName: nt.user?.name ?? null,
        targetUsername: nt.user?.username ?? null,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.patch("/news/:id/status", async (req, res, next) => {
  try {
    const newsId = parseIntOrNull(req.params.id);
    const action = trimOrEmpty(req.body?.action).toLowerCase();
    const reason = trimOrEmpty(req.body?.reason);

    if (!newsId) {
      return res.status(404).json({ error: "Article not found." });
    }

    const article = await prisma.news.findUnique({ where: { newsId } });
    if (!article) {
      return res.status(404).json({ error: "Article not found." });
    }

    let newStatus;
    let notifMsg;

    if (action === "approve") {
      newStatus = "Approved";
      notifMsg = `Article Approved: '${article.title}' has been approved by Admin and is awaiting publication.`;
    } else if (action === "publish") {
      if (article.status !== "Approved" && article.status !== "Published") {
        return res.status(400).json({ error: "Article must be approved before publishing." });
      }
      newStatus = "Published";
      notifMsg = `Article Published: '${article.title}' is now live on the public news portal.`;
    } else if (action === "approve_publish") {
      newStatus = "Published";
      notifMsg = `Article Approved & Published: '${article.title}' is now live on the public news portal.`;
    } else if (action === "reject") {
      newStatus = "Rejected";
      const suffix = reason ? ` Reason: ${reason}` : "";
      notifMsg = `Article Rejected: '${article.title}' was not approved for publication.${suffix}`;
    } else {
      return res.status(400).json({ error: "Invalid moderation action." });
    }

    await prisma.$transaction([
      prisma.news.update({
        where: { newsId },
        data: { status: newStatus },
      }),
      prisma.notification.create({
        data: {
          userId: article.authorId,
          message: notifMsg,
          status: "Unread",
        },
      }),
    ]);

    return res.json({
      message: `Article #${newsId} status updated to ${newStatus}. Reporter notified.`,
      status: newStatus,
    });
  } catch (err) {
    return next(err);
  }
});

router.delete("/news/:id", async (req, res, next) => {
  try {
    const newsId = parseIntOrNull(req.params.id);
    if (!newsId) {
      return res.status(404).json({ error: "Article not found." });
    }

    const article = await prisma.news.findUnique({ where: { newsId } });
    if (!article) {
      return res.status(404).json({ error: "Article not found." });
    }

    await prisma.news.delete({ where: { newsId } });
    return res.json({ message: `Article '${article.title}' deleted.` });
  } catch (err) {
    return next(err);
  }
});

router.post("/users", async (req, res, next) => {
  try {
    const name = trimOrEmpty(req.body?.name);
    const email = trimOrEmpty(req.body?.email).toLowerCase();
    const username = trimOrEmpty(req.body?.username);
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const role = trimOrEmpty(req.body?.role).toLowerCase();

    if (!VALID_ROLES.has(role)) {
      return res.status(400).json({ error: "Invalid role specified." });
    }
    if (name.length < 2 || !isValidEmail(email) || !isValidUsername(username) || password.length < 6) {
      return res.status(400).json({
        error: "Provide valid name, email, username (3-30 alphanumeric/underscore), and password (min 6 chars).",
      });
    }

    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: email, mode: "insensitive" } },
          { username: { equals: username, mode: "insensitive" } },
        ],
      },
    });
    if (existing) {
      const msg =
        existing.email.toLowerCase() === email.toLowerCase()
          ? "An account with this email address already exists."
          : "This username is already taken. Please choose another.";
      return res.status(409).json({ error: msg });
    }

    const passwordHash = await hashPassword(password);
    const created = await prisma.user.create({
      data: { name, email, username, password: passwordHash, role },
      select: { userId: true, name: true, email: true, username: true, role: true },
    });

    return res.status(201).json({
      message: `New ${role} account '${username}' created successfully.`,
      user: created,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch("/users/:id/role", async (req, res, next) => {
  try {
    const userId = parseIntOrNull(req.params.id);
    const newRole = trimOrEmpty(req.body?.role).toLowerCase();

    if (!VALID_ROLES.has(newRole)) {
      return res.status(400).json({ error: "Invalid role selected." });
    }
    if (!userId) {
      return res.status(404).json({ error: "User not found." });
    }
    if (userId === req.user.userId && newRole !== "admin") {
      return res.status(400).json({ error: "You cannot change your own admin role." });
    }

    const target = await prisma.user.findUnique({ where: { userId } });
    if (!target) {
      return res.status(404).json({ error: "User not found." });
    }

    await prisma.user.update({ where: { userId }, data: { role: newRole } });
    return res.json({ message: `Updated role for '${target.username}' to ${newRole}.` });
  } catch (err) {
    return next(err);
  }
});

router.delete("/users/:id", async (req, res, next) => {
  try {
    const userId = parseIntOrNull(req.params.id);
    if (!userId) {
      return res.status(404).json({ error: "User not found." });
    }
    if (userId === req.user.userId) {
      return res.status(400).json({ error: "You cannot delete your own active admin account." });
    }

    const target = await prisma.user.findUnique({ where: { userId } });
    if (!target) {
      return res.status(404).json({ error: "User not found." });
    }

    await prisma.user.delete({ where: { userId } });
    return res.json({ message: `User '${target.username}' deleted.` });
  } catch (err) {
    return next(err);
  }
});

router.post("/categories", async (req, res, next) => {
  try {
    const categoryName = trimOrEmpty(req.body?.categoryName ?? req.body?.category_name);
    if (categoryName.length < 2) {
      return res.status(400).json({ error: "Category name must be at least 2 characters long." });
    }

    const existing = await prisma.category.findFirst({
      where: { categoryName: { equals: categoryName, mode: "insensitive" } },
    });
    if (existing) {
      return res.status(409).json({ error: `Category '${categoryName}' already exists.` });
    }

    const created = await prisma.category.create({ data: { categoryName } });
    return res.status(201).json({
      message: `Category '${categoryName}' added.`,
      category: created,
    });
  } catch (err) {
    return next(err);
  }
});

router.delete("/categories/:id", async (req, res, next) => {
  try {
    const categoryId = parseIntOrNull(req.params.id);
    if (!categoryId) {
      return res.status(404).json({ error: "Category not found." });
    }

    const cat = await prisma.category.findUnique({
      where: { categoryId },
      include: { _count: { select: { news: true } } },
    });

    if (!cat) {
      return res.status(404).json({ error: "Category not found." });
    }
    if (cat._count.news > 0) {
      return res.status(409).json({
        error: `Cannot delete category '${cat.categoryName}' because articles are currently assigned to it.`,
      });
    }

    await prisma.category.delete({ where: { categoryId } });
    return res.json({ message: `Category '${cat.categoryName}' deleted.` });
  } catch (err) {
    return next(err);
  }
});

router.delete("/comments/:id", async (req, res, next) => {
  try {
    const commentId = parseIntOrNull(req.params.id);
    if (!commentId) {
      return res.status(404).json({ error: "Comment not found." });
    }

    const existing = await prisma.comment.findUnique({ where: { commentId } });
    if (!existing) {
      return res.status(404).json({ error: "Comment not found." });
    }

    await prisma.comment.delete({ where: { commentId } });
    return res.json({ message: `Comment #${commentId} removed.` });
  } catch (err) {
    return next(err);
  }
});

router.post("/notifications", async (req, res, next) => {
  try {
    const target = trimOrEmpty(String(req.body?.targetUserId ?? req.body?.target_user_id ?? "all"));
    const message = trimOrEmpty(req.body?.message);

    if (message.length < 5) {
      return res.status(400).json({ error: "Notification message must be at least 5 characters long." });
    }

    let userIdVal = null;
    if (target && target.toLowerCase() !== "all") {
      const parsed = parseIntOrNull(target);
      if (!parsed) {
        return res.status(400).json({ error: "Selected recipient user does not exist." });
      }
      const userExists = await prisma.user.findUnique({ where: { userId: parsed } });
      if (!userExists) {
        return res.status(400).json({ error: "Selected recipient user does not exist." });
      }
      userIdVal = parsed;
    }

    const created = await prisma.notification.create({
      data: {
        userId: userIdVal,
        message,
        status: "Unread",
      },
    });

    return res.status(201).json({
      message: "Notification sent successfully.",
      notification: created,
    });
  } catch (err) {
    return next(err);
  }
});

router.delete("/notifications/:id", async (req, res, next) => {
  try {
    const notificationId = parseIntOrNull(req.params.id);
    if (!notificationId) {
      return res.status(404).json({ error: "Notification not found." });
    }

    const existing = await prisma.notification.findUnique({ where: { notificationId } });
    if (!existing) {
      return res.status(404).json({ error: "Notification not found." });
    }

    await prisma.notification.delete({ where: { notificationId } });
    return res.json({ message: "Notification deleted." });
  } catch (err) {
    return next(err);
  }
});

export default router;
