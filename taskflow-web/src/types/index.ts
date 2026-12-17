/**
 * 与后端 API 契约对应的类型定义
 * 字段与 taskflow-api 的 Prisma 模型 / 响应结构保持一致
 */

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE'

export interface User {
  id: string
  email: string
  createdAt: string
  updatedAt: string
}

export interface Task {
  id: string
  title: string
  description: string | null
  status: TaskStatus,
  statusText?: string,
  ownerId: string
  createdAt: string
  updatedAt: string
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

/** 任务列表分页响应 */
export interface TaskListResponse {
  items: Task[]
  pagination: Pagination
}

/** 登录响应 */
export interface LoginResponse {
  access_token: string
  user: User
}
