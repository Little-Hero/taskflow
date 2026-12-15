# ARCHITECTURE — TaskFlow API

> **⚠️ 本文档是 AI 生成初稿，待人类学习者改写并答辩。**
> 人类应能用自己的话解释每一节，并能回答末尾的 5 个问题。

---

## 1. 架构总览

```
┌─────────────────────────────────────────────────────┐
│                    Client（前端）                    │
└──────────────────────┬──────────────────────────────┘
                       │ HTTP / JSON
                       ▼
┌─────────────────────────────────────────────────────┐
│              NestJS Application                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐ │
│  │  Main    │→ │  Modules │→ │  AuthGuard        │ │
│  │ (入口)   │  │          │  │  ValidationPipe   │ │
│  └────┬─────┘  └────┬─────┘  └────────┬─────────┘ │
│       │             │                 │             │
│  ┌────▼─────────────▼─────────────────▼──────────┐ │
│  │         Controllers → Services                 │ │
│  └────────────────────┬──────────────────────────┘ │
│                       │                             │
│  ┌────────────────────▼──────────────────────────┐ │
│  │        PrismaService（ORM 层）                 │ │
│  └────────────────────┬──────────────────────────┘ │
└───────────────────────┼─────────────────────────────┘
                        │ Prisma Query
                        ▼
         ┌─────────────────────────────┐
         │        PostgreSQL           │
         └─────────────────────────────┘
```

## 2. 分层设计

### 2.1 为什么要分层？

NestJS 的核心设计就是**模块化分层**：

| 层 | 职责 | 示例 |
|----|------|------|
| **Controller** | 处理 HTTP 请求/响应，参数校验，调用 Service | `TaskController`、`AuthController` |
| **Service** | 业务逻辑，数据处理，权限判断 | `TaskService`、`AuthService` |
| **PrismaService** | 数据库访问的单一入口 | 全局注入 |
| **DTO** | 请求参数结构定义 + class-validator 校验 | `CreateTaskDto` |
| **Guard** | 鉴权逻辑，拦截非法访问 | `JwtAuthGuard` |
| **Filter** | 统一异常处理 | `AllExceptionsFilter` |

**好处**：替换某一层（比如换 ORM）时影响最小，业务逻辑和 HTTP 协议解耦。

### 2.2 模块划分

```
AppModule（根模块）
├── ConfigModule（全局，读 .env）
├── PrismaModule（全局，数据库连接）
├── AuthModule（注册/登录/JWT）
└── TaskModule（任务 CRUD）
```

每个模块内部自包含，依赖通过 NestJS 的 DI 容器注入。

## 3. JWT 认证设计

### 3.1 JWT Payload 放什么？

**只放最小必要字段**：

```json
{ "sub": "用户ID", "email": "用户邮箱" }
```

**为什么不放更多？**
- Payload 是 Base64 编码（非加密），任何人都能解码查看
- Payload 越大，每个请求体积越大
- 敏感信息（如角色、权限）应从 DB 实时查询，不能信任 Token

### 3.2 认证流程

```
注册：POST /auth/register → bcrypt 哈希密码 → 存 User → 返回用户信息
登录：POST /auth/login   → 查邮箱 → bcrypt.compare → 签发 JWT → 返回 token
请求：GET  /tasks        → JwtAuthGuard 拦截 → 校验签名+过期 → 查 DB 取完整用户 → 挂 request.user
```

### 3.3 密码哈希

使用 `bcrypt`（自适应哈希算法），轮数 `BCRYPT_ROUNDS=10`。

- 哈希是单向的，无法还原明文
- 每次哈希结果不同（加盐），防彩虹表

### 3.4 JWT 配置

- 过期时间：1 小时（阶段一安全优先，不做 refresh token）
- 密钥来源：环境变量 `JWT_SECRET`

## 4. 数据模型

### 4.1 Schema

```prisma
model User {
  id            String   @id @default(cuid())
  email         String   @unique          // 邮箱唯一索引
  passwordHash  String
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  tasks         Task[]                    // 1:N 关系
}

model Task {
  id          String    @id @default(cuid())
  title       String
  description String?
  status      TaskStatus @default(TODO)
  ownerId     String                        // 外键
  owner       User      @relation(...)
  @@index([ownerId])                        // ownerId 单列索引
}
```

### 4.2 索引设计

**选择 `ownerId` 单列索引**，理由：
- 最高频查询：`SELECT * FROM tasks WHERE ownerId = ?`
- `status` 字段基数小（只有 3 个枚举值），单独加索引意义不大
- 如果后续出现「按用户+状态查询」的高频场景，可以再加复合索引

### 4.3 关系设计

User 1:N Task，`onDelete: Cascade` —— 用户删除时其任务自动清理。

## 5. 权限校验

访问他人任务返回 **403 Forbidden**（而非 404 Not Found）。

- 403：开发/调试期更直观，明确告诉你"这个资源存在但不属于你"
- 404：生产期更隐蔽，但调试困难
- 阶段一选择 403，人类可根据需要调整

## 6. 输入校验

使用 `class-validator` + `class-transformer`：

```typescript
// main.ts 全局管道
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,            // 剥离 DTO 中未定义的字段
  forbidNonWhitelisted: true, // 非法字段 → 400 Bad Request
  transform: true,            // 自动转换类型（如 string → number）
}));
```

## 7. 错误处理

`AllExceptionsFilter` 全局过滤器，统一响应格式：

```json
{
  "statusCode": 404,
  "message": "任务不存在",
  "error": "Not Found",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "path": "/tasks/xxx"
}
```

---

## 🧑‍💻 人类必须能解释的 5 个问题

1. **为什么 JWT payload 只放 `sub` 和 `email`？** 放多了会有什么安全风险？
回复：payload是使用base64编码去传输，传多了信息不安全，token也并不是唯一校验，可能造假，还是需要从DB查询后才行
订正：jwt会验证签名，造不了假，但是payload可能添加role='admin'等，拿到后带上可以破解系统
2. **`ownerId` 索引为什么单列而不是复合 `ownerId+status`？** 什么场景下需要改成复合？
回复：ownerId可以理解成基本每次请求都必带，因为用户需要登录后才能操作自己的数据必定要带自己的token和用户id
订正：SQL查询'where = ownerId'是高频条件，适合建索引，并且不用查全表；复合场景是增加筛选条件，比如用户状态、用户部门等
3. **如果 Task 要支持"一个任务分配给多个人"，Schema 怎么改？** 需要加什么中间表？
回复：我的理解中，task既然是多人，那就需要把单列索引放开，外键ownerId要能多选。至于怎么改schema以及中间表是什么，在我写下这些答案时还不会，
4. **bcrypt 和 MD5 有什么区别？** 为什么密码哈希不能用 MD5？
回复：两者都是单向哈希，本质区别是 bcrypt 慢 + 自带盐。MD5 计算太快，现代 GPU 每秒能算几十亿次，暴力破解密码成本极低；而且 MD5 无盐，同密码永远同结果，黑客可以用彩虹表（预算好的密码→MD5 映射）秒查。bcrypt 自带盐（同密码每次哈希不同）、计算慢（可调 rounds，10 轮约 100ms 一次），暴力破解成本高 1000 倍以上。
5. **403 和 404 在权限场景下各有什么优缺点？** 生产环境该用哪个？
回复：403在状态码中是拒绝访问，如果使用403外部就能清楚的知道是某一个用户信息不正确从而调整后继续进攻服务器；404将直接提示他找不到，从而减少暴露风险，不过上文说的对，开发环境下还是需要区分的。执行生产环境自然是用404
---

## 🤖 AI 主动做的 3 个技术取舍

| # | 决策 | 原因 | 潜在代价 |
|---|------|------|----------|
| 1 | **不用 Refresh Token**，只用 1h access token | 阶段一保持简单，刷新机制放到阶段二 | 用户 1h 后需重新登录 |
| 2 | **不用 RBAC 角色体系**，只用 owner 级权限 | 阶段一无多角色需求 | 后续加管理员角色需重构 |
| 3 | **Prisma 7 稳定版而非 Prisma 8 rc** | rc 版本与 NestJS 生态兼容性存疑 | 无法体验 Prisma 8 的新 API（但影响不大） |

---

## 📅 待扩展点（阶段二+实现）

- [ ] Redis 缓存任务列表
- [ ] Refresh Token + 双 Token 方案
- [ ] 任务全文搜索
- [ ] Docker + docker-compose
- [ ] GitHub Actions CI
- [ ] 部署到 Railway/Render
