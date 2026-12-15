# TaskFlow API — 阶段一：后端地基

> 带 JWT 认证的 NestJS + Prisma + PostgreSQL REST API

## 📦 技术栈

| 组件 | 版本 |
|------|------|
| NestJS | 12.x |
| Prisma | 7.x |
| PostgreSQL | 14+ |
| Node.js | 20+ |
| TypeScript | 6.x |

## 🚀 快速启动

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env`，然后修改 `DATABASE_URL` 为你的 PostgreSQL 连接串：

```bash
cp .env.example .env
```

### 3. 数据库迁移 + 种子

```bash
# 创建数据库表结构
npm run prisma:migrate -- --name init

# 填充测试数据（可选）
npm run prisma:seed
```

### 4. 启动服务

```bash
# 开发模式（热重载）
npm run start:dev

# 生产模式
npm run build && npm run start:prod
```

服务默认运行在 http://localhost:3000

## 🔌 API 接口

所有接口返回统一 JSON 格式，错误响应包含 `statusCode`, `message`, `error`。

### 认证

| 方法 | 路径 | 说明 | 需登录 |
|------|------|------|--------|
| POST | `/auth/register` | 用户注册 | ❌ |
| POST | `/auth/login` | 用户登录（返回 JWT） | ❌ |
| GET | `/auth/me` | 获取当前用户信息 | ✅ |

### 任务

| 方法 | 路径 | 说明 | 需登录 |
|------|------|------|--------|
| POST | `/tasks` | 创建任务 | ✅ |
| GET | `/tasks` | 任务列表（分页） | ✅ |
| GET | `/tasks/:id` | 单个任务 | ✅ |
| PATCH | `/tasks/:id` | 更新任务 | ✅ |
| DELETE | `/tasks/:id` | 删除任务 | ✅ |

### curl 示例

```bash
# 1. 注册
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@test.com","password":"Pass1234"}'

# 2. 登录
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@test.com","password":"Pass1234"}'

# 3. 用 Token 创建任务
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>" \
  -d '{"title":"我的第一个任务","status":"TODO"}'

# 4. 获取我的任务列表
curl http://localhost:3000/tasks \
  -H "Authorization: Bearer <YOUR_TOKEN>"

# 5. 分页 + 状态过滤
curl "http://localhost:3000/tasks?page=1&limit=10&status=TODO" \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

## 🗂️ 项目结构

```
taskflow-api/
├── prisma/
│   ├── schema.prisma       # 数据模型定义
│   └── seed.ts             # 种子脚本
├── src/
│   ├── auth/               # 认证模块
│   │   ├── dto/            # 请求校验 DTO
│   │   ├── guards/         # JWT Guard
│   │   ├── strategies/     # Passport JWT 策略
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   └── auth.module.ts
│   ├── task/               # 任务模块（结构同上）
│   ├── prisma/             # Prisma 全局模块
│   ├── common/             # 公共组件（过滤器、装饰器）
│   ├── app.module.ts       # 根模块
│   └── main.ts             # 应用入口
├── .env.example
├── prisma.config.ts        # Prisma 7 配置
├── ARCHITECTURE.md         # 架构设计（待人类改写）
└── README.md
```

## 🛠️ 常用命令

| 命令 | 说明 |
|------|------|
| `npm run start:dev` | 开发模式启动（热重载） |
| `npm run build` | 编译 TypeScript |
| `npm run format` | Prettier 格式化 |
| `npm run prisma:generate` | 重新生成 Prisma Client |
| `npm run prisma:migrate` | 创建并应用迁移 |
| `npm run prisma:seed` | 运行种子脚本 |
| `npm run prisma:studio` | 打开 Prisma Studio（可视化数据库管理） |

## 📝 测试账号

运行种子脚本后可用以下账号登录：

- 邮箱：`test@taskflow.dev`
- 密码：`Test1234`

## ⚠️ 注意事项

- **Prisma 7 变化**：`datasource.url` 已从 `schema.prisma` 移至 `prisma.config.ts`
- **ESM 模式**：所有导入必须带 `.js` 扩展名（而非 `.ts`）
- **生产部署前**：务必修改 `JWT_SECRET` 为随机强密钥
