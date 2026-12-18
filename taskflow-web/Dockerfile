# ============================================================================
# TaskFlow Web — 两阶段构建：npm ci + vite build → Nginx 托管静态文件
# ============================================================================
#
# 为什么 Nginx：
#   Vite 构建产物就是一堆 HTML/CSS/JS 静态文件，不需要 Node 进程服务。
#   Nginx 是业界标准选择，内存占用 20MB 以内（比起一个 Node 省 100MB），
#   并发静态请求性能远超 Node。
#
# 为什么用 nginx:alpine：
#   Alpine 镜像只有 ~8MB，比 Debian 版 nginx 小 5 倍。
#   前端不需要 glibc 原生模块，alpine 的 musl 完全够用。
# ============================================================================

# ----------------------------------------------------------------------------
# 阶段一：build — npm ci + vite build
# ----------------------------------------------------------------------------
FROM node:22-alpine AS build

WORKDIR /app

# 先拷依赖文件利用缓存
COPY package.json package-lock.json ./
RUN npm ci

# 再拷源码 + 构建配置
# 注意 index.html 必须在根目录，Vite build 时会扫描它
COPY index.html ./
COPY vite.config.ts ./
COPY tsconfig.app.json tsconfig.json tsconfig.node.json ./
COPY env.d.ts ./
COPY public ./public/
COPY src ./src/

# vite build 默认输出到 dist/ 目录
# VITE_API_BASE_URL 可以用 build-args 覆盖，但本项目默认走同源 /api，
# 不需要额外配置，Vite proxy 只在开发环境起作用
RUN npm run build

# ----------------------------------------------------------------------------
# 阶段二：nginx — 只带静态文件
# ----------------------------------------------------------------------------
FROM nginx:1.27-alpine AS runner

# nginx 默认配置在 /etc/nginx/nginx.conf
# 我们把自定义的 sites 配置拷进去覆盖默认行为
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 把构建产物拷到 nginx 默认静态目录 /usr/share/nginx/html
# 阶段一 build 出来的是 dist/，nginx 里我们期望目录名叫 html/
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

# nginx 容器没有 CMD 覆盖时会用镜像自带的 "nginx -g 'daemon off;'"
# daemon off 让 nginx 在前台运行，Docker 才能正确管理进程
