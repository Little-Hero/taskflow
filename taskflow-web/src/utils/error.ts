import type { AxiosError } from 'axios'

interface ApiErrorBody {
  message?: string | string[]
}

/**
 * 从后端统一错误结构里提取可展示文案
 * 后端 ValidationPipe 可能返回字符串数组，这里统一合并
 */
export function extractApiError(error: unknown, fallback: string): string {
  const err = error as AxiosError<ApiErrorBody>
  const message = err.response?.data?.message
  if (Array.isArray(message)) return message.join('；')
  if (typeof message === 'string' && message) return message
  return fallback
}
