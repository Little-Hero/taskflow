<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { extractApiError } from '@/utils/error'
import { validateEmail, validatePassword } from '@/utils/validate'
import '@/assets/auth.css'

const auth = useAuthStore()
const router = useRouter()

const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const errorMessage = ref('')
const loading = ref(false)

async function handleSubmit() {
  errorMessage.value = ''

  const emailError = validateEmail(email.value)
  if (emailError) {
    errorMessage.value = emailError
    return
  }

  const passwordError = validatePassword(password.value)
  if (passwordError) {
    errorMessage.value = passwordError
    return
  }

  if (password.value !== confirmPassword.value) {
    errorMessage.value = '两次输入的密码不一致'
    return
  }

  loading.value = true
  try {
    // 注册成功后 store 会自动登录
    await auth.register(email.value.trim(), password.value)
    await router.replace('/tasks')
  } catch (error) {
    errorMessage.value = extractApiError(error, '注册失败，请稍后重试')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <form class="auth-card" @submit.prevent="handleSubmit">
      <h1>注册 TaskFlow</h1>
      <p class="auth-subtitle">创建账号后自动登录</p>

      <p v-if="errorMessage" class="auth-error">{{ errorMessage }}</p>

      <div class="field">
        <label for="email">邮箱</label>
        <input
          id="email"
          v-model="email"
          type="email"
          autocomplete="username"
          placeholder="you@example.com"
        />
      </div>

      <div class="field">
        <label for="password">密码</label>
        <input
          id="password"
          v-model="password"
          type="password"
          autocomplete="new-password"
          placeholder="至少 8 位，含字母和数字"
        />
      </div>

      <div class="field">
        <label for="confirm-password">确认密码</label>
        <input
          id="confirm-password"
          v-model="confirmPassword"
          type="password"
          autocomplete="new-password"
          placeholder="再次输入密码"
        />
      </div>

      <button class="auth-submit" type="submit" :disabled="loading">
        {{ loading ? '注册中…' : '注册' }}
      </button>

      <p class="auth-footer">已有账号？<RouterLink to="/login">去登录</RouterLink></p>
    </form>
  </div>
</template>
