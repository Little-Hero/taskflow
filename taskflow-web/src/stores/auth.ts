import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import * as authApi from '@/api/auth'
import { TOKEN_KEY, USER_KEY } from '@/api/http'
import type { User } from '@/types'

/** 从 localStorage 恢复用户信息，解析失败返回 null */
function loadStoredUser(): User | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as User
  } catch {
    return null
  }
}

/**
 * 认证状态：token + 用户信息
 * 同时写入 localStorage，刷新页面不丢失登录态
 */
export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem(TOKEN_KEY))
  const user = ref<User | null>(loadStoredUser())

  const isAuthenticated = computed(() => Boolean(token.value))

  /** 统一写入内存 + localStorage */
  function persist(nextToken: string, nextUser: User) {
    token.value = nextToken
    user.value = nextUser
    localStorage.setItem(TOKEN_KEY, nextToken)
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser))
  }

  async function login(email: string, password: string) {
    const data = await authApi.login({ email, password })
    persist(data.access_token, data.user)
  }

  /** 注册成功后直接登录，省去用户手动再登一次 */
  async function register(email: string, password: string) {
    await authApi.register({ email, password })
    await login(email, password)
  }

  function logout() {
    token.value = null
    user.value = null
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  }

  /** 用 token 换取最新用户信息，可顺便验证 token 是否过期 */
  async function refreshMe() {
    const me = await authApi.fetchMe()
    user.value = me
    localStorage.setItem(USER_KEY, JSON.stringify(me))
    return me
  }

  return { token, user, isAuthenticated, login, register, logout, refreshMe }
})
