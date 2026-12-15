<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import * as taskApi from '@/api/tasks'
import { extractApiError } from '@/utils/error'
import type { Task, TaskStatus } from '@/types'

const props = defineProps<{ task: Task | null }>()
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ saved: [] }>()

const title = ref('')
const description = ref('')
const status = ref<TaskStatus>('TODO')
const errorMessage = ref('')
const submitting = ref(false)

const isEdit = computed(() => props.task !== null)

// 每次打开弹窗时回填/重置表单
watch(visible, (open) => {
  if (!open) return
  errorMessage.value = ''
  if (props.task) {
    title.value = props.task.title
    description.value = props.task.description ?? ''
    status.value = props.task.status
  } else {
    title.value = ''
    description.value = ''
    status.value = 'TODO'
  }
})

async function handleSubmit() {
  errorMessage.value = ''

  const trimmedTitle = title.value.trim()
  if (!trimmedTitle) {
    errorMessage.value = '请输入任务标题'
    return
  }
  if (trimmedTitle.length > 200) {
    errorMessage.value = '标题不能超过 200 字'
    return
  }

  submitting.value = true
  try {
    const payload = {
      title: trimmedTitle,
      description: description.value.trim() || undefined,
      status: status.value,
    }

    if (props.task) {
      await taskApi.updateTask(props.task.id, payload)
    } else {
      await taskApi.createTask(payload)
    }

    visible.value = false
    emit('saved')
  } catch (error) {
    errorMessage.value = extractApiError(error, '保存失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div v-if="visible" class="dialog-mask" @click.self="visible = false">
    <form class="dialog" @submit.prevent="handleSubmit">
      <h2>{{ isEdit ? '编辑任务' : '新建任务' }}</h2>

      <p v-if="errorMessage" class="dialog-error">{{ errorMessage }}</p>

      <div class="field">
        <label for="task-title">标题</label>
        <input id="task-title" v-model="title" maxlength="200" placeholder="要做什么？" />
      </div>

      <div class="field">
        <label for="task-desc">描述（可选）</label>
        <textarea id="task-desc" v-model="description" rows="3" maxlength="2000" />
      </div>

      <div class="field">
        <label for="task-status">状态</label>
        <select id="task-status" v-model="status">
          <option value="TODO">待办</option>
          <option value="IN_PROGRESS">进行中</option>
          <option value="DONE">已完成</option>
        </select>
      </div>

      <div class="dialog-actions">
        <button type="button" class="btn-ghost" @click="visible = false">取消</button>
        <button type="submit" class="btn-primary" :disabled="submitting">
          {{ submitting ? '保存中…' : '保存' }}
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.dialog-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  z-index: 10;
}

.dialog {
  width: 100%;
  max-width: 440px;
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.18);
}

.dialog h2 {
  margin: 0 0 18px;
  font-size: 18px;
  color: #1f2329;
}

.dialog-error {
  background: #fef0f0;
  color: #f56c6c;
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 13px;
  margin: 0 0 14px;
}

.field {
  margin-bottom: 14px;
}

.field label {
  display: block;
  font-size: 13px;
  color: #4e5969;
  margin-bottom: 6px;
}

.field input,
.field textarea,
.field select {
  width: 100%;
  box-sizing: border-box;
  padding: 9px 12px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  font-size: 14px;
  font-family: inherit;
  outline: none;
  transition: border-color 0.2s;
}

.field input:focus,
.field textarea:focus,
.field select:focus {
  border-color: #3370ff;
}

.field textarea {
  resize: vertical;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
}

.btn-primary {
  border: 0;
  border-radius: 8px;
  padding: 9px 18px;
  background: #3370ff;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-ghost {
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  padding: 8px 18px;
  background: #fff;
  color: #4e5969;
  font-size: 14px;
  cursor: pointer;
}
</style>
