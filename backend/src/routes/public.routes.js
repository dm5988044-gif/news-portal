import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { parseIntOrNull, serializeArticle, trimOrEmpty } from "../utils/validators.js";

const router = Router();

router.get("/health", async (_req, res) => {
  const dbUrl = process.env.DATABASE_URL || "";
  if (!dbUrl || dbUrl.includes("ep-your-neon-host")) {
    return res.status(503).json({
      status: "error",
      database: "disconnected",
      error: "DATABASE_URL in backend/.env is still set to the placeholder Neon host.",
    });
  }
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.json({ status: "ok", database: "postgresql-neon" });
  } catch (err) {
    return res.status(503).json({
      status: "error",
      database: "disconnected",
      error: err?.message || "Database connection failed.",
    });
  }
});

router.get("/categories", async (req, res, next) => {
  try {
    const scope = trimOrEmpty(req.query.scope).toLowerCase();
    const categories = await prisma.category.findMany({
      orderBy: { categoryName: "asc" },
      include: {
        _count: {
          select: {
            news: scope === "published" ? { where: { status: "Published" } } : true,
          },
        },
      },
    });

    return res.json({
      categories: categories.map((cat) => ({
        categoryId: cat.categoryId,
        categoryName: cat.categoryName,
        articleCount: cat._count.news,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/news", async (req, res, next) => {
  try {
    const keyword = trimOrEmpty(req.query.q);
    const categoryId = parseIntOrNull(req.query.category);
    const dateFilter = trimOrEmpty(req.query.date);

    const where = { status: "Published" };

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (keyword) {
      where.OR = [
        { title: { contains: keyword, mode: "insensitive" } },
        { content: { contains: keyword, mode: "insensitive" } },
        { author: { name: { contains: keyword, mode: "insensitive" } } },
      ];
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(dateFilter)) {
      const start = new Date(`${dateFilter}T00:00:00.000Z`);
      if (!Number.isNaN(start.getTime())) {
        const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
        where.date = { gte: start, lt: end };
      }
    }

    const articles = await prisma.news.findMany({
      where,
      orderBy: [{ date: "desc" }, { newsId: "desc" }],
      include: {
        author: { select: { name: true, username: true } },
        category: { select: { categoryName: true } },
        _count: { select: { comments: true } },
      },
    });

    return res.json({
      articles: articles.map(serializeArticle),
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/news/:id", async (req, res, next) => {
  try {
    const newsId = parseIntOrNull(req.params.id);
    if (!newsId) {
      return res.status(404).json({ error: "News article not found." });
    }

    const article = await prisma.news.findUnique({
      where: { newsId },
      include: {
        author: { select: { name: true, username: true } },
        category: { select: { categoryName: true } },
        _count: { select: { comments: true } },
      },
    });

    if (!article) {
      return res.status(404).json({ error: "News article not found." });
    }

    if (article.status !== "Published") {
      const isOwner = req.user && req.user.userId === article.authorId;
      const isAdmin = req.user && req.user.role === "admin";
      if (!isOwner && !isAdmin) {
        return res.status(403).json({ error: "This news article is not published yet." });
      }
    }

    const [comments, related] = await Promise.all([
      prisma.comment.findMany({
        where: { newsId },
        orderBy: [{ date: "desc" }, { commentId: "desc" }],
        include: {
          user: { select: { name: true, username: true, role: true } },
        },
      }),
      prisma.news.findMany({
        where: {
          status: "Published",
          categoryId: article.categoryId,
          newsId: { not: newsId },
        },
        orderBy: [{ date: "desc" }, { newsId: "desc" }],
        take: 3,
        include: {
          author: { select: { name: true, username: true } },
          category: { select: { categoryName: true } },
          _count: { select: { comments: true } },
        },
      }),
    ]);

    return res.json({
      article: serializeArticle(article),
      comments: comments.map((cm) => ({
        commentId: cm.commentId,
        userId: cm.userId,
        newsId: cm.newsId,
        comment: cm.comment,
        date: cm.date.toISOString(),
        commenterName: cm.user.name,
        commenterUsername: cm.user.username,
        commenterRole: cm.user.role,
      })),
      related: related.map(serializeArticle),
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/news/:id/comments", requireAuth, async (req, res, next) => {
  try {
    const newsId = parseIntOrNull(req.params.id);
    const commentText = trimOrEmpty(req.body?.comment);

    if (!newsId) {
      return res.status(404).json({ error: "Article not found." });
    }

    const article = await prisma.news.findUnique({ where: { newsId } });
    if (!article) {
      return res.status(404).json({ error: "Article not found." });
    }
    if (article.status !== "Published") {
      return res.status(400).json({ error: "Comments can only be posted on published articles." });
    }
    if (!commentText) {
      return res.status(400).json({ error: "Comment cannot be empty. Please write your feedback before submitting." });
    }
    if (commentText.length > 1000) {
      return res.status(400).json({ error: "Comment is too long (maximum 1000 characters)." });
    }

    const created = await prisma.comment.create({
      data: {
        userId: req.user.userId,
        newsId,
        comment: commentText,
      },
      include: {
        user: { select: { name: true, username: true, role: true } },
      },
    });

    return res.status(201).json({
      message: "Your comment has been posted.",
      comment: {
        commentId: created.commentId,
        userId: created.userId,
        newsId: created.newsId,
        comment: created.comment,
        date: created.date.toISOString(),
        commenterName: created.user.name,
        commenterUsername: created.user.username,
        commenterRole: created.user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/notifications", async (req, res, next) => {
  try {
    const breakingLimit = Math.min(parseIntOrNull(req.query.limit) || 30, 50);

    const breaking = await prisma.notification.findMany({
      where: { userId: null },
      orderBy: [{ date: "desc" }, { notificationId: "desc" }],
      take: breakingLimit,
    });

    let personal = [];
    let unreadCount = 0;

    if (req.user) {
      [personal, unreadCount] = await Promise.all([
        prisma.notification.findMany({
          where: { userId: req.user.userId },
          orderBy: [{ date: "desc" }, { notificationId: "desc" }],
          take: 50,
        }),
        prisma.notification.count({
          where: { userId: req.user.userId, status: "Unread" },
        }),
      ]);
    }

    return res.json({
      breaking: breaking.map((n) => ({
        notificationId: n.notificationId,
        userId: null,
        message: n.message,
        date: n.date.toISOString(),
        status: n.status,
      })),
      personal: personal.map((n) => ({
        notificationId: n.notificationId,
        userId: n.userId,
        message: n.message,
        date: n.date.toISOString(),
        status: n.status,
      })),
      unreadCount,
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/notifications/read-all", requireAuth, async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.userId, status: "Unread" },
      data: { status: "Read" },
    });
    return res.json({ message: "All personal notifications marked as read." });
  } catch (err) {
    return next(err);
  }
});

router.post("/notifications/:id/read", requireAuth, async (req, res, next) => {
  try {
    const notificationId = parseIntOrNull(req.params.id);
    if (!notificationId) {
      return res.status(404).json({ error: "Notification not found." });
    }

    const updated = await prisma.notification.updateMany({
      where: { notificationId, userId: req.user.userId },
      data: { status: "Read" },
    });

    if (updated.count === 0) {
      return res.status(404).json({ error: "Notification not found." });
    }
    return res.json({ message: "Notification marked as read." });
  } catch (err) {
    return next(err);
  }
});

export default router;
