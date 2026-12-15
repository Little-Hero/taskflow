import axios, { AxiosError } from 'axios'

/** 本地存储 key（authStore 与拦截器共用，避免循环依赖） */
export const TOKEN_KEY = 'taskflow_token'
export const USER_KEY = 'taskflow_user'

/**
 * 全局 axios 实例
 * - baseURL 走 /api，开发环境由 vite proxy 转发到后端
 * - 请求自动携带 JWT
 * - 401 统一清理登录态并跳回登录页
 */
const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
})

// 请求拦截：自动附加 Authorization
http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 响应拦截：401 统一处理
http.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const url = error.config?.url ?? ''
    // 登录/注册接口的 401 属于业务校验失败，交给页面展示，不做跳转
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register')

    if (error.response?.status === 401 && !isAuthEndpoint) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      // 避免在登录页重复跳转
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  },
)

export default http
