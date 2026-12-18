<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import * as taskApi from '@/api/tasks'
import * as utilsApi from '@/api/utils'
import TaskFormDialog from '@/components/TaskFormDialog.vue'
import { useAuthStore } from '@/stores/auth'
import { extractApiError } from '@/utils/error'
import type { Task, TaskStatus } from '@/types'

const auth = useAuthStore()
const router = useRouter()

const tasks = ref<Task[]>([])
const page = ref(1)
const limit = 10
const statusFilter = ref<TaskStatus | ''>('')
const total = ref(0)
const totalPages = ref(0)

const loading = ref(false)
const errorMessage = ref('')
const actionError = ref('')

const dialogVisible = ref(false)
const editingTask = ref<Task | null>(null)

const STATUS_OPTIONS = ref<utilsApi.TaskStatusOption[]>([
  { value: 'TODO', label: '待办' },
  { value: 'IN_PROGRESS', label: '进行中' },
  { value: 'DONE', label: '已完成' },
])

async function loadTasks() {
  loading.value = true
  errorMessage.value = ''
  try {
    const data = await taskApi.fetchTasks({
      page: page.value,
      limit,
      status: statusFilter.value || undefined,
    })
    tasks.value = data.items
    total.value = data.pagination.total
    totalPages.value = data.pagination.totalPages
  } catch (error) {
    errorMessage.value = extractApiError(error, '任务加载失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

/** 从后端拉状态字典填充下拉选项，失败则保留初始默认值 */
async function loadEnums() {
  try {
    const enums = await utilsApi.fetchTaskEnums()
    // 后端返回数组本身就是选项顺序，直接映射
    STATUS_OPTIONS.value = enums.statuses.map((item: utilsApi.TaskStatusOption) => ({
      value: item.value,
      label: item.label,
    }))
  } catch {
    // 失败时静默，保留初始硬编码作为 fallback
  }
}

onMounted(async () => {
  // 刷新页面后补全用户信息（token 失效时由拦截器跳登录）
  if (!auth.user) {
    try {
      await auth.refreshMe()
    } catch {
      // 401 已由 http 拦截器统一处理
    }
  }
  loadEnums() // 先拉字典，再加载任务
  await loadTasks()
})

// 切换筛选条件时回到第一页
watch(statusFilter, () => {
  page.value = 1
  loadTasks()
})

function changePage(next: number) {
  if (next < 1 || next > totalPages.value || next === page.value) return
  page.value = next
  loadTasks()
}

function openCreate() {
  editingTask.value = null
  dialogVisible.value = true
}

function openEdit(task: Task) {
  editingTask.value = task
  dialogVisible.value = true
}

async function handleSaved() {
  dialogVisible.value = false
  await loadTasks()
}

/** 状态变更：乐观更新——先改本地，失败再回滚 */
async function changeStatus(task: Task, nextStatus: TaskStatus) {
  if (task.status === nextStatus) return
  actionError.value = ''

  const previousStatus = task.status
  task.status = nextStatus

  try {
    const updated = await taskApi.updateTask(task.id, { status: nextStatus })
    Object.assign(task, updated)
  } catch (error) {
    task.status = previousStatus
    actionError.value = extractApiError(error, '状态更新失败，已回滚')
  }
}

function onStatusChange(task: Task, event: Event) {
  const value = (event.target as HTMLSelectElement).value as TaskStatus
  changeStatus(task, value)
}

async function removeTask(task: Task) {
  if (!window.confirm(`确定删除「${task.title}」吗？`)) return
  actionError.value = ''

  try {
    await taskApi.deleteTask(task.id)
    // 当前页只剩这一条时，删除后回到上一页
    if (tasks.value.length === 1 && page.value > 1) {
      page.value -= 1
    }
    await loadTasks()
  } catch (error) {
    actionError.value = extractApiError(error, '删除失败，请稍后重试')
  }
}

function handleLogout() {
  auth.logout()
  router.replace('/login')
}
</script>

<template>
  <div class="tasks-page">
    <header class="topbar">
      <strong class="brand">TaskFlow</strong>
      <div v-if="auth.user" class="user-area">
        <span class="email">{{ auth.user.email }}</span>
        <button class="btn-ghost" type="button" @click="handleLogout">退出</button>
      </div>
    </header>

    <main class="content">
      <div class="toolbar">
        <h1>
          我的任务
          <span v-if="total" class="total">（{{ total }}）</span>
        </h1>
        <div class="toolbar-actions">
          <select v-model="statusFilter" class="control">
            <option value="">全部状态</option>
            <option v-for="item in STATUS_OPTIONS" :key="item.value" :value="item.value">
              {{ item.label }}
            </option>
          </select>
          <button class="btn-primary" type="button" @click="openCreate">新建任务</button>
        </div>
      </div>

      <p v-if="actionError" class="alert">{{ actionError }}</p>

      <div v-if="loading" class="state">正在加载任务…</div>

      <div v-else-if="errorMessage" class="state">
        <p class="error-text">{{ errorMessage }}</p>
        <button class="btn-primary" type="button" @click="loadTasks">重试</button>
      </div>

      <div v-else-if="tasks.length === 0" class="state">
        <p>暂时没有任务</p>
        <button class="btn-primary" type="button" @click="openCreate">创建第一个任务</button>
      </div>

      <ul v-else class="task-list">
        <li v-for="task in tasks" :key="task.id" class="task-item">
          <div class="task-main">
            <p class="task-title" :class="{ done: task.status === 'DONE' }">
              <span>{{ task.title }}</span>
            </p>
            <p v-if="task.description" class="task-desc" :class="{ done: task.status === 'DONE' }">
              {{ task.description }}
            </p>
          </div>

          <select
            class="control status-select"
            :value="task.status"
            @change="onStatusChange(task, $event)"
          >
            <option v-for="item in STATUS_OPTIONS" :key="item.value" :value="item.value">
              {{ item.label }}
            </option>
          </select>

          <div class="task-actions">
            <button class="btn-ghost" type="button" @click="openEdit(task)">编辑</button>
            <button class="btn-ghost danger" type="button" @click="removeTask(task)">删除</button>
          </div>
        </li>
      </ul>

      <div v-if="!loading && !errorMessage && totalPages > 1" class="pagination">
        <button class="btn-ghost" type="button" :disabled="page <= 1" @click="changePage(page - 1)">
          上一页
        </button>
        <span class="page-info">{{ page }} / {{ totalPages }}</span>
        <button
          class="btn-ghost"
          type="button"
          :disabled="page >= totalPages"
          @click="changePage(page + 1)"
        >
          下一页
        </button>
      </div>
    </main>

    <TaskFormDialog v-model:visible="dialogVisible" :task="editingTask" @saved="handleSaved" />
  </div>
</template>

<style scoped>
.tasks-page {
  min-height: 100vh;
  background: #f5f6f8;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  height: 56px;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.brand {
  font-size: 15px;
  color: #1f2329;
}

.user-area {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  color: #4e5969;
}

.content {
  max-width: 860px;
  margin: 0 auto;
  padding: 28px 24px 60px;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.toolbar h1 {
  font-size: 20px;
  color: #1f2329;
  margin: 0;
}

.total {
  font-size: 14px;
  color: #8a919f;
  font-weight: normal;
}

.toolbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.control {
  padding: 8px 12px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  background: #fff;
  font-size: 13px;
  color: #1f2329;
  outline: none;
}

.alert {
  background: #fef0f0;
  color: #f56c6c;
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 13px;
  margin: 0 0 14px;
}

.state {
  padding: 60px 0;
  text-align: center;
  color: #8a919f;
  font-size: 14px;
}

.state .btn-primary {
  margin-top: 12px;
}

.error-text {
  color: #f56c6c;
}

.task-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.task-item {
  display: flex;
  align-items: center;
  gap: 14px;
  background: #fff;
  border-radius: 10px;
  padding: 14px 16px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}

.task-main {
  flex: 1;
  min-width: 0;
}

.task-title {
  margin: 0;
  font-size: 15px;
  color: #1f2329;
  word-break: break-word;
}

.task-desc {
  margin: 4px 0 0;
  font-size: 13px;
  color: #8a919f;
  word-break: break-word;
}

.task-title.done,
.task-desc.done {
  color: #8a919f;
  text-decoration: line-through;
}

.status-select {
  flex-shrink: 0;
}

.task-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.btn-primary {
  border: 0;
  border-radius: 8px;
  padding: 9px 16px;
  background: #3370ff;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}

.btn-ghost {
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  padding: 7px 14px;
  background: #fff;
  color: #4e5969;
  font-size: 13px;
  cursor: pointer;
}

.btn-ghost:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-ghost.danger {
  color: #f56c6c;
  border-color: #fbc4c4;
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-top: 22px;
  font-size: 13px;
  color: #4e5969;
}
</style>
