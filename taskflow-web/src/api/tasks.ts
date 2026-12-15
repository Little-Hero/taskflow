import http from './http'
import type { Task, TaskListResponse, TaskStatus } from '@/types'

export interface TaskQuery {
  page?: number
  limit?: number
  status?: TaskStatus
}

export interface CreateTaskPayload {
  title: string
  description?: string
  status?: TaskStatus
}

export type UpdateTaskPayload = Partial<CreateTaskPayload>

/** 分页查询当前用户的任务 */
export function fetchTasks(params: TaskQuery) {
  return http.get<TaskListResponse>('/tasks', { params }).then((res) => res.data)
}

export function createTask(payload: CreateTaskPayload) {
  return http.post<Task>('/tasks', payload).then((res) => res.data)
}

export function updateTask(id: string, payload: UpdateTaskPayload) {
  return http.patch<Task>(`/tasks/${id}`, payload).then((res) => res.data)
}

export function deleteTask(id: string) {
  return http.delete<{ message: string }>(`/tasks/${id}`).then((res) => res.data)
}
