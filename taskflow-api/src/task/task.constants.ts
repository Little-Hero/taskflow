import type { TaskStatus } from '@prisma/client';

/** 任务状态字典项 — value 供存储/传输，label 供展示，color 供前端徽章渲染 */
export interface TaskStatusOption {
  value: TaskStatus;
  label: string;
  color?: string;
}

/** 任务状态 — 与 Prisma enum 保持一致 */
export const TASK_STATUS_OPTIONS: TaskStatusOption[] = [
  { value: 'TODO', label: '待办', color: '#909399' },
  { value: 'IN_PROGRESS', label: '进行中', color: '#e6a23c' },
  { value: 'DONE', label: '已完成', color: '#67c23a' },
];

// 内部查找用：从数组派生，不重复维护
export const TASK_STATUS_DICT = Object.fromEntries(
  TASK_STATUS_OPTIONS.map((i) => [i.value, i]),
) as Record<TaskStatus, TaskStatusOption>;

/**
 * 显式状态流转表 — 每个 key 是当前状态，value 是允许跳转的目标状态
 * 规则：相邻双向可跳、禁止跨级
 * 想加 CANCELLED 或改规则，只改这一张表
 */
export const ALLOWED_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  TODO: ['IN_PROGRESS'],
  IN_PROGRESS: ['TODO', 'DONE'],
  DONE: ['IN_PROGRESS'],
};

/** 判断两个状态是否允许跳转（同状态返回 true，跳过校验） */
export function canTransition(from: TaskStatus, to: TaskStatus): boolean {
  if (from === to) return true;
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

/** 构造 422 错误信息："当前是 TODO，不能直接跳到 DONE" */
export function buildTransitionErrorMessage(
  from: TaskStatus,
  to: TaskStatus,
): string {
  return `状态不允许从「${TASK_STATUS_DICT[from].label}」跳到「${TASK_STATUS_DICT[to].label}」`;
}
