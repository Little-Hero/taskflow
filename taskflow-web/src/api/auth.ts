import http from './http'
import type { LoginResponse, User } from '@/types'

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  email: string
  password: string
}

/** 注册：成功仅返回用户信息，不签发 token */
export function register(payload: RegisterPayload) {
  return http.post<User>('/auth/register', payload).then((res) => res.data)
}

/** 登录：返回 access_token + 用户信息 */
export function login(payload: LoginPayload) {
  return http.post<LoginResponse>('/auth/login', payload).then((res) => res.data)
}

/** 获取当前登录用户（用于刷新后校验 token 是否仍然有效） */
export function fetchMe() {
  return http.get<User>('/auth/me').then((res) => res.data)
}
