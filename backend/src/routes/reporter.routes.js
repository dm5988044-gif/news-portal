import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireRole } from "../middleware/auth.js";
import { uploadArticleImage } from "../middleware/upload.js";
import {
  defaultImageForCategory,
  parseIntOrNull,
  serializeArticle,
  trimOrEmpty,
} from "../utils/validators.js";

const router = Router();
router.use(requireRole("reporter"));

router.get("/dashboard", async (req, res, next) => {
  try {
    const [articles, categories, notifications] = await Promise.all([
      prisma.news.findMany({
        where: { authorId: req.user.userId },
        orderBy: [{ date: "desc" }, { newsId: "desc" }],
        include: {
          author: { select: { name: true, username: true } },
          category: { select: { categoryName: true } },
          _count: { select: { comments: true } },
        },
      }),
      prisma.category.findMany({ orderBy: { categoryName: "asc" } }),
      prisma.notification.findMany({
        where: { userId: req.user.userId },
        orderBy: [{ date: "desc" }, { notificationId: "desc" }],
        take: 8,
      }),
    ]);

    const stats = {
      total: articles.length,
      pending: articles.filter((a) => a.status === "Pending").length,
      approved: articles.filter((a) => a.status === "Approved").length,
      published: articles.filter((a) => a.status === "Published").length,
      rejected: articles.filter((a) => a.status === "Rejected").length,
    };

    return res.json({
      stats,
      articles: articles.map(serializeArticle),
      categories: categories.map((c) => ({
        categoryId: c.categoryId,
        categoryName: c.categoryName,
      })),
      notifications: notifications.map((n) => ({
        notificationId: n.notificationId,
        message: n.message,
        date: n.date.toISOString(),
        status: n.status,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/news", uploadArticleImage, async (req, res, next) => {
  try {
    const title = trimOrEmpty(req.body?.title);
    const content = trimOrEmpty(req.body?.content);
    const categoryId = parseIntOrNull(req.body?.category ?? req.body?.categoryId);

    const errors = [];
    if (title.length < 5) {
      errors.push("Headline title must be at least 5 characters long.");
    }
    if (content.length < 20) {
      errors.push("Article content must be at least 20 characters long.");
    }

    const category = categoryId
      ? await prisma.category.findUnique({ where: { categoryId } })
      : null;
    if (!category) {
      errors.push("Please select a valid news category.");
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], errors });
    }

    const imagePath = req.file
      ? `images/uploads/${req.file.filename}`
      : defaultImageForCategory(category.categoryName);

    const created = await prisma.news.create({
      data: {
        title,
        content,
        authorId: req.user.userId,
        categoryId,
        image: imagePath,
        status: "Pending",
      },
      include: {
        author: { select: { name: true, username: true } },
        category: { select: { categoryName: true } },
        _count: { select: { comments: true } },
      },
    });

    return res.status(201).json({
      message: "Article submitted successfully and is now Pending Admin review.",
      article: serializeArticle(created),
    });
  } catch (err) {
    return next(err);
  }
});

router.put("/news/:id", uploadArticleImage, async (req, res, next) => {
  try {
    const newsId = parseIntOrNull(req.params.id);
    if (!newsId) {
      return res.status(404).json({ error: "Article not found." });
    }

    const existing = await prisma.news.findUnique({ where: { newsId } });
    if (!existing || existing.authorId !== req.user.userId) {
      return res.status(404).json({ error: "Article not found or permission denied." });
    }
    if (existing.status !== "Pending" && existing.status !== "Rejected") {
      return res.status(400).json({ error: "Only Pending or Rejected articles can be edited." });
    }

    const title = trimOrEmpty(req.body?.title);
    const content = trimOrEmpty(req.body?.content);
    const categoryId = parseIntOrNull(req.body?.category ?? req.body?.categoryId);
    const category = categoryId
      ? await prisma.category.findUnique({ where: { categoryId } })
      : null;

    if (title.length < 5 || content.length < 20 || !category) {
      return res.status(400).json({
        error: "Provide a valid title (min 5 chars), category, and content (min 20 chars).",
      });
    }

    const imagePath = req.file ? `images/uploads/${req.file.filename}` : existing.image;

    const updated = await prisma.news.update({
      where: { newsId },
      data: {
        title,
        content,
        categoryId,
        image: imagePath,
        date: new Date(),
        status: "Pending",
      },
      include: {
        author: { select: { name: true, username: true } },
        category: { select: { categoryName: true } },
        _count: { select: { comments: true } },
      },
    });

    return res.json({
      message: "Article updated and resubmitted for Admin review.",
      article: serializeArticle(updated),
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

    const existing = await prisma.news.findUnique({ where: { newsId } });
    if (!existing || existing.authorId !== req.user.userId) {
      return res.status(404).json({ error: "Article not found." });
    }
    if (existing.status !== "Pending" && existing.status !== "Rejected") {
      return res.status(400).json({ error: "Approved or Published articles cannot be deleted by reporters." });
    }

    await prisma.news.delete({ where: { newsId } });
    return res.json({ message: "Draft submission deleted." });
  } catch (err) {
    return next(err);
  }
});

export default router;
