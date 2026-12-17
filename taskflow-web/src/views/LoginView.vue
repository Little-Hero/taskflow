<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { extractApiError } from '@/utils/error'
import { validateEmail } from '@/utils/validate'
import '@/assets/auth.css'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const email = ref('')
const password = ref('')
const errorMessage = ref('')
const loading = ref(false)
// 测试账号结构
interface TestUser {
  name: string
  pass: string
}

const testUserList = ref<TestUser[]>([
  { name: 'test@taskflow.dev', pass: 'Test1234' },
  { name: 'you@gmail.com', pass: 'Pass1234' },
  { name: 'you1@gmail.com', pass: 'Pass1234' },
  { name: 'you@test.com', pass: 'Pass1234' },
  { name: 'user@test.com', pass: 'Pass1234' },
])

async function handleSubmit() {
  errorMessage.value = ''

  const emailError = validateEmail(email.value)
  if (emailError) {
    errorMessage.value = emailError
    return
  }
  if (!password.value) {
    errorMessage.value = '请输入密码'
    return
  }

  loading.value = true
  try {
    await auth.login(email.value.trim(), password.value)
    // 支持登录后被守卫拦下时的回跳
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/tasks'
    await router.replace(redirect)
  } catch (error) {
    errorMessage.value = extractApiError(error, '登录失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

const fill = (item: TestUser) => {
  email.value = item.name
  password.value = item.pass
}
</script>

<template>
  <div class="auth-page">
    <form class="auth-card" @submit.prevent="handleSubmit">
      <h1>登录 TaskFlow</h1>
      <p class="auth-subtitle">使用邮箱和密码登录</p>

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
          autocomplete="current-password"
          placeholder="至少 8 位，含字母和数字"
        />
      </div>

      <button class="auth-submit" type="submit" :disabled="loading">
        {{ loading ? '登录中…' : '登录' }}
      </button>

      <p class="auth-footer">还没有账号？<RouterLink to="/register">去注册</RouterLink></p>

      <p class="auth-hint">测试账号：</p>
      <p class="auth-hint" v-for="item in testUserList" :key="item.name" @click="fill(item)">
        {{ item.name }} / {{ item.pass }}
      </p>
    </form>
  </div>
</template>
