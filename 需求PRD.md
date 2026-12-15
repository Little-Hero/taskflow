# PRD：TaskFlow API（阶段一）

## 1. 目标
构建一个带 JWT 认证的 REST API，支持用户注册、登录、任务 CRUD。
不包含前端。完成后可作为阶段二全栈项目后端。

## 2. 技术栈
NestJS + PostgreSQL + Prisma + JWT + class-validator。
本地开发需提供 `.env.example` 和启动说明。

## 3. 角色
- 未登录用户：只能注册、登录。
- 登录用户：只能访问和操作自己的任务。

## 4. 功能需求
### 4.1 认证
- POST /auth/register：邮箱 + 密码注册，密码必须哈希存储。
- POST /auth/login：返回 access token。
- GET /auth/me：需 JWT，返回当前用户基本信息。
- 未授权访问受保护接口返回 401。
- 访问他人资源返回 403 或 404（二选一并在文档说明）。

### 4.2 任务
- POST /tasks：创建任务，字段 title 必填，description 可选，status 默认 TODO。
- GET /tasks：获取当前用户任务列表，支持分页。
- GET /tasks/:id：获取单个任务，仅限本人。
- PATCH /tasks/:id：更新 title/description/status，仅限本人。
- DELETE /tasks/:id：删除任务，仅限本人。
- status 枚举：TODO / IN_PROGRESS / DONE。

## 5. 数据模型
User：id, email(unique), passwordHash, createdAt, updatedAt。
Task：id, title, description?, status, ownerId, createdAt, updatedAt。
关系：User 1:N Task。
必须为 ownerId 或常用查询字段添加至少一个索引，并在文档说明理由。

## 6. 非功能需求
- 输入校验：DTO + class-validator。
- 错误响应结构统一：statusCode, message, error。
- 密码不得明文返回。
- JWT secret 从环境变量读取。
- 提供种子脚本创建 1 个测试用户和 3 个任务。

## 7. 交付物
- Git 仓库
- prisma/schema.prisma
- .env.example
- README：启动、迁移、种子、curl 示例
- ARCHITECTURE.md 初稿（标注“待人类改写”）
- “人类必须能解释的 5 个问题”清单

## 8. 验收标准
- 本地可启动，迁移和种子可执行。
- 注册/登录/me 可用。
- 未登录访问 /tasks 返回 401。
- 用户 A 不能读取或修改用户 B 的任务。
- 任务 CRUD 和分页可用。
- Prisma Schema 有 User/Task 关系和至少一个索引。
- 能指出至少一处 AI 生成后被人类修改/拒绝的地方。

## 9. 待人类决策项（执行 AI 不得替人类决定）
1. 访问他人资源返回 403 还是 404？
2. Task 索引加在 ownerId 还是 ownerId+status 复合索引？为什么？
3. 是否做软删除？本阶段默认不做。
4. 密码最小长度和复杂度要求。
5. JWT 过期时间设多久。

## 10. 执行 AI 工作流要求
先输出 PLAN，等人类确认后再 IMPL。
每完成一个模块输出：改动文件、验证命令、风险、待人类确认项。
不得替人类写最终版 ARCHITECTURE.md 解释。