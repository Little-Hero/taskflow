// Prisma 7 配置文件 — 替代 schema.prisma 中的 datasource.url
// 注意：Prisma 7 CLI 不再自动加载 .env，必须在这里手动引入
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  earlyAccess: true,
  schema: "prisma/schema.prisma",
  // Prisma 7 要求迁移类命令在这里提供 datasource.url
  datasource: {
    url: process.env.DATABASE_URL,
  },
  migrations: {
    path: "prisma/migrations",
  },
});
