import "dotenv/config";
import { createApp } from "./app.js";
import { prisma } from "./lib/prisma.js";

const PORT = Number(process.env.PORT) || 5000;
const app = createApp();

const server = app.listen(PORT, () => {
  console.log("============================================================");
  console.log("  Online News Portal — Node.js + Prisma Backend Started!");
  console.log(`  API URL:  http://localhost:${PORT}/api`);
  console.log("  Database: PostgreSQL (Neon via Prisma)");
  console.log("============================================================");
});

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
