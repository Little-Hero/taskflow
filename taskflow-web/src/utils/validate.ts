/**
 * 前端校验规则
 * 与后端 DTO 保持一致：邮箱格式、密码至少 8 位且同时含字母和数字
 */

export function validateEmail(email: string): string | null {
  if (!email.trim()) return '请输入邮箱'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return '邮箱格式不正确'
  return null
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) return '密码至少 8 位'
  if (!/[A-Za-z]/.test(password)) return '密码必须包含字母'
  if (!/\d/.test(password)) return '密码必须包含数字'
  return null
}
