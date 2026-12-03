import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { prisma } from "./lib/prisma.js";
import { attachUser } from "./middleware/auth.js";
import authRoutes from "./routes/auth.routes.js";
import publicRoutes from "./routes/public.routes.js";
import reporterRoutes from "./routes/reporter.routes.js";
import adminRoutes from "./routes/admin.routes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicImagesDir = path.resolve(__dirname, "../public/images");

export function createApp() {
  const app = express();
  const allowedOrigin = process.env.FRONTEND_URL || "http://localhost:3000";

  app.use(
    cors({
      origin: allowedOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(attachUser);

  // Serve sample illustrations and reporter-uploaded images
  app.use("/images", express.static(publicImagesDir));
  app.use("/static/images", express.static(publicImagesDir));

  const apiInfoHandler = async (_req, res) => {
    const dbUrl = process.env.DATABASE_URL || "";
    const isPlaceholder = !dbUrl || dbUrl.includes("ep-your-neon-host");
    let databaseStatus = "disconnected";
    let databaseError = null;

    if (isPlaceholder) {
      databaseError =
        "DATABASE_URL in backend/.env still uses the placeholder Neon host. Replace it with your Neon PostgreSQL connection string.";
    } else {
      try {
        await prisma.$queryRaw`SELECT 1`;
        databaseStatus = "connected";
      } catch (err) {
        databaseError = err?.message || "Failed to connect to PostgreSQL.";
      }
    }

    res.json({
      service: "Online News Portal API",
      status: databaseStatus === "connected" ? "ok" : "degraded",
      database: databaseStatus,
      ...(databaseError ? { databaseError } : {}),
      endpoints: [
        "GET /api/health",
        "GET /api/news",
        "GET /api/news/:id",
        "GET /api/categories",
        "GET /api/notifications",
        "GET /api/auth/me",
        "POST /api/auth/login",
        "POST /api/auth/register",
        "GET /api/reporter/dashboard",
        "GET /api/admin/dashboard",
      ],
    });
  };

  app.get("/", apiInfoHandler);
  app.get("/api", apiInfoHandler);

  app.use("/api/auth", authRoutes);
  app.use("/api", publicRoutes);
  app.use("/api/reporter", reporterRoutes);
  app.use("/api/admin", adminRoutes);

  app.use("/api/*", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  app.use((err, _req, res, _next) => {
    console.error("[Backend Error]", err);
    const dbUrl = process.env.DATABASE_URL || "";
    if (!dbUrl || dbUrl.includes("ep-your-neon-host")) {
      return res.status(503).json({
        error:
          "Neon PostgreSQL is not configured yet. Update DATABASE_URL and DIRECT_URL in backend/.env, then run 'npm run prisma:push' and 'npm run db:seed'.",
      });
    }
    const status = err.status || 500;
    return res.status(status).json({
      error: status >= 500 ? err.message || "Internal server error." : err.message,
    });
  });

  return app;
}
