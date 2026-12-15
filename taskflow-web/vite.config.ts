import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '127.0.0.1',
    proxy: {
      // 开发环境把 /api 转发到本地后端，浏览器视角同源，无需处理 CORS
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        // 后端路由没有 /api 前缀，转发时去掉
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
