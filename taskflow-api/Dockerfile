# ============================================================================
# TaskFlow API — Docker 多阶段构建
# ============================================================================
#
# 为什么用"多阶段"：
#   第一阶段装依赖、编译 TypeScript；第二阶段只拷编译产物 + 运行时依赖。
#   最终镜像只有 ~300MB，而整个 node_modules + 源码有 1GB+。
#
# 为什么选 node:22-bookworm-slim 而非 alpine：
#   alpine 用 musl libc，bcrypt、Prisma 引擎等原生模块会遇到兼容坑；
#   bookworm-slim 基于 Debian，glibc，和你本地开发环境一致，构建更稳。
#
# 缓存利用：
#   先 COPY package*.json 再 npm ci —— 只要依赖没变，这一层就能复用，
#   改业务代码 → 只重跑 COPY src + build，几十秒而不是几分钟。
# ============================================================================

# ----------------------------------------------------------------------------
# 阶段一：builder — 装依赖 + 编译 TypeScript
# ----------------------------------------------------------------------------
FROM node:22-bookworm-slim AS builder

# WORKDIR 会自动创建目录，之后的 RUN/COPY 都在这个目录下执行
WORKDIR /app

# openssl 是 Prisma CLI 依赖（Prisma 5+ 用它来生成和验证 schema）
# 没装的话 npx prisma generate 会直接失败，报 "prisma: command not found" 或 openssl 相关错误
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# 第一步：只拷依赖声明文件 —— 最大层缓存命中率
# package.json 和 package-lock.json 只要没变，npm ci 这一层就完全复用
COPY package.json package-lock.json ./

# 用 ci 而不是 install：ci 严格按 lockfile 装，保证和你本地版本完全一致
# --omit=dev 会跳过 devDependencies（@nestjs/cli、typescript 等），
# 但 nest-cli 编译前还是需要 devDeps，所以 builder 阶段先全装
RUN npm ci

# 第二步：拷 Prisma schema 和迁移文件
# prisma migrate deploy 在运行时需要 schema.prisma 和 migrations 目录
# 如果放在运行时镜像里忘了拷，会报 "Prisma schema not found"
COPY prisma ./prisma/

# 第三步：拷业务源码 + 编译配置
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src/
COPY nest-cli.json ./

# postinstall 会自动跑 prisma generate，生成 @prisma/client
# 然后 nest build 把 TypeScript 编译到 dist/，可直接 node 运行
RUN npm run build

# ----------------------------------------------------------------------------
# 阶段二：runner — 只带运行时依赖 + 编译产物
# ----------------------------------------------------------------------------
# 注意：重新 FROM = 全新环境，builder 里的东西全部丢弃
FROM node:22-bookworm-slim AS runner

WORKDIR /app

# 运行时也要 openssl（Prisma engine 运行时用到）
# 但 builder 里的 nest/cli/typescript 等 devDeps 都不会带进来
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates tini \
    && rm -rf /var/lib/apt/lists/*

# tini 是什么：一个极简的 init 进程（~1KB）
# Node 进程被 docker stop 发送 SIGTERM 时，Node 可能不会立刻终止，
# tini 作为 PID 1 负责正确转发电信号，避免容器 10 秒超时被 SIGKILL 强杀
ENTRYPOINT ["/usr/bin/tini", "--"]

# 这里只拷生产依赖：--omit=dev 后 node_modules 小很多（约 150MB vs 完整 500MB）
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# 从 builder 阶段拷编译产物和 Prisma 运行时文件
# --from=builder 是跨阶段拷贝的关键字
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

# 环境变量：生产默认值，可被 docker-compose 的 .env 文件覆盖
ENV NODE_ENV=production \
    PORT=3000

EXPOSE 3000

# NestJS 生产启动命令 —— 不要用 "npm run start:prod"
# 因为那样会额外启一个 shell 进程再拉 node，PID 不是 node 本身
# 直接 node dist/main.js，这样 tini 才能正确管理信号
CMD ["node", "dist/main.js"]
