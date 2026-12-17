import http from './http'

/** 任务状态字典项 — 与后端 TaskStatusOption 结构对齐 */
export interface TaskStatusOption {
  value: string // 枚举值，如 'TODO'
  label: string // 中文文案，如 '待办'
  color?: string // 建议颜色，如 '#909399'
}

/** GET /tasks/enums 返回结构 */
export interface TaskEnumsResponse {
  statuses: TaskStatusOption[]
  defaultStatus: string
}

/** 获取任务状态字典 */
export function fetchTaskEnums() {
  return http.get<TaskEnumsResponse>('/tasks/enums').then((res) => res.data)
}
