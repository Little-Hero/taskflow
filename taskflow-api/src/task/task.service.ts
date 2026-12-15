import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { QueryTaskDto } from './dto/query-task.dto.js';

/**
 * TaskService — 任务 CRUD + 权限校验
 * 权限规则：用户只能读写自己的任务；访问他人任务返回 403 Forbidden
 */
@Injectable()
export class TaskService {
  private readonly logger = new Logger(TaskService.name);

  constructor(private readonly prisma: PrismaService) {}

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
    return task;
  }

  /**
   * 分页获取当前用户的任务列表
   */
  async findAll(userId: string, query: QueryTaskDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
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

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 获取单个任务（带权限校验）
   */
  async findOne(userId: string, taskId: string) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });

    if (!task) {
      throw new NotFoundException('任务不存在');
    }
    if (task.ownerId !== userId) {
      throw new ForbiddenException('无权访问该任务');
    }

    return task;
  }

  /**
   * 更新任务（带权限校验）
   */
  async update(userId: string, taskId: string, dto: UpdateTaskDto) {
    // 先查出任务，做权限校验
    await this.findOne(userId, taskId);

    const task = await this.prisma.task.update({
      where: { id: taskId },
      data: dto,
    });

    this.logger.log(`任务更新: ${taskId} (用户 ${userId})`);
    return task;
  }

  /**
   * 删除任务（带权限校验）
   */
  async remove(userId: string, taskId: string) {
    // 先查出任务，做权限校验
    await this.findOne(userId, taskId);

    await this.prisma.task.delete({ where: { id: taskId } });
    this.logger.log(`任务删除: ${taskId} (用户 ${userId})`);

    return { message: '删除成功' };
  }
}
