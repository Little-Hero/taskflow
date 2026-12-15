// Prisma 种子脚本 — 创建 1 个测试用户 + 3 个示例任务
// 运行方式：npm run prisma:seed
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import * as bcrypt from "bcrypt";

// Prisma 7 必须通过 driver adapter 连接数据库
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 开始播种...");

  // 清理旧数据（开发期方便重复运行）
  await prisma.task.deleteMany({});
  await prisma.user.deleteMany({});

  // 1. 创建测试用户
  const passwordHash = await bcrypt.hash("Test1234", 10);
  const user = await prisma.user.create({
    data: {
      email: "test@taskflow.dev",
      passwordHash,
    },
  });
  console.log(`✅ 用户创建: ${user.email}`);
  console.log(`   登录密码: Test1234`);

  // 2. 创建 3 个示例任务
  const tasks = await Promise.all([
    prisma.task.create({
      data: {
        title: "熟悉 NestJS 框架",
        description: "阅读官方文档，理解 Module / Controller / Service 分层",
        status: "DONE",
        ownerId: user.id,
      },
    }),
    prisma.task.create({
      data: {
        title: "学习 Prisma ORM",
        description: "定义 Schema，写查询，理解关系映射",
        status: "IN_PROGRESS",
        ownerId: user.id,
      },
    }),
    prisma.task.create({
      data: {
        title: "完成阶段一项目",
        description: "带 JWT 认证的 REST API",
        status: "TODO",
        ownerId: user.id,
      },
    }),
  ]);

  console.log(`✅ 任务创建: ${tasks.length} 个`);
  console.log("🌱 播种完成！");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
