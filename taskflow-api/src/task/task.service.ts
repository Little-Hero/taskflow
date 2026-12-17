import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  UnprocessableEntityException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { QueryTaskDto } from './dto/query-task.dto.js';
import {
  canTransition,
  buildTransitionErrorMessage,
  TASK_STATUS_DICT,
} from './task.constants.js';
import type { Task, TaskStatus } from '@prisma/client';

/** 任务视图模型 — 后端附加中文 label，前端不必再硬编码 */
export type TaskWithStatusText = Task & {
  statusText: string;
  statusColor?: string;
};

/** 把 Prisma Task 转成带中文状态的视图模型 */
function withStatusMeta(task: Task): TaskWithStatusText {
  const meta = TASK_STATUS_DICT[task.status];
  return { ...task, statusText: meta.label, statusColor: meta.color };
}

/** 任务列表查询结果（同时用作缓存值结构） */
export interface TaskListResult {
  items: TaskWithStatusText[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * TaskService — 任务 CRUD + 权限校验 + 状态流转
 * 权限：用户只能读写自己的任务；访问他人返回 403
 * 缓存：列表查询走 Cache-Aside，写操作后按用户维度失效
 */
@Injectable()
export class TaskService {
  private readonly logger = new Logger(TaskService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  /** 列表缓存 key：用户 + 分页 + 筛选条件共同决定 */
  private buildListCacheKey(
    userId: string,
    page: number,
    limit: number,
    status?: string,
  ): string {
    return `tasks:${userId}:p${page}:l${limit}:s${status ?? 'ALL'}`;
  }

  /** 写操作后失效该用户的全部列表缓存 */
  private async invalidateListCache(userId: string): Promise<void> {
    const removed = await this.redis.delByPattern(`tasks:${userId}:*`);
    if (removed > 0) {
      this.logger.log(`缓存失效: 用户 ${userId} 清除 ${removed} 个 key`);
    }
  }

  /**
   * 创建任务
   */
  async create(userId: string, dto: CreateTaskDto) {
    const task = await this.prisma.task.create({
      data: {
        ...dto,
        ownerId: userId,
      },
    });
    this.logger.log(`任务创建: ${task.id} (用户 ${userId})`);
    await this.invalidateListCache(userId);
    return withStatusMeta(task);
  }

  /**
   * 分页获取当前用户的任务列表
   */
  async findAll(userId: string, query: QueryTaskDto): Promise<TaskListResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const cacheKey = this.buildListCacheKey(userId, page, limit, query.status);

    // 1. 先读缓存
    const cached = await this.redis.get<TaskListResult>(cacheKey);
    if (cached) {
      this.logger.log(`缓存命中: ${cacheKey}`);
      return cached;
    }

    // 2. 未命中 → 查询数据库
    const skip = (page - 1) * limit;
    const where = {
      ownerId: userId,
      ...(query.status ? { status: query.status } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.task.count({ where }),
    ]);

    const result: TaskListResult = {
      items: items.map(withStatusMeta),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    // 3. 回填缓存
    const ttl = Number(process.env.CACHE_TTL ?? 60);
    await this.redis.set(cacheKey, result, ttl);
    this.logger.log(`缓存写入: ${cacheKey} (TTL ${ttl}s)`);

    return result;
  }

  /**
   * 获取单个任务（带权限校验）
   */
  async findOne(userId: string, taskId: string): Promise<TaskWithStatusText> {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });

    if (!task) {
      throw new NotFoundException('任务不存在');
    }
    if (task.ownerId !== userId) {
      throw new ForbiddenException('无权访问该任务');
    }

    return withStatusMeta(task);
  }

  /**
   * 更新任务（带权限校验 + 状态流转校验）
   * 只改标题/描述不动 status 时不做流转校验
   */
  async update(userId: string, taskId: string, dto: UpdateTaskDto) {
    // 权限校验 + 拿到当前状态
    const current = await this.findOne(userId, taskId);

    // 只在前端传了 status 且与当前不同时才校验流转
    if (dto.status && dto.status !== current.status) {
      if (!canTransition(current.status, dto.status as TaskStatus)) {
        throw new UnprocessableEntityException(
          buildTransitionErrorMessage(current.status, dto.status as TaskStatus),
        );
      }
    }

    const task = await this.prisma.task.update({
      where: { id: taskId },
      data: dto,
    });

    this.logger.log(`任务更新: ${taskId} (用户 ${userId})`);
    await this.invalidateListCache(userId);
    return withStatusMeta(task);
  }

  /**
   * 删除任务（带权限校验）
   */
  async remove(userId: string, taskId: string) {
    await this.findOne(userId, taskId);

    await this.prisma.task.delete({ where: { id: taskId } });
    this.logger.log(`任务删除: ${taskId} (用户 ${userId})`);
    await this.invalidateListCache(userId);

    return { message: '删除成功' };
  }
}
