import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { TaskService } from './task.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { QueryTaskDto } from './dto/query-task.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { TASK_STATUS_OPTIONS } from './task.constants.js';
import type { TaskStatus } from '@prisma/client';

type AuthUser = { id: string; email: string };

/**
 * TaskController — 任务接口
 * 接口需 JWT 登录；枚举接口供前端动态拉取字典和流转规则
 *
 * POST   /tasks          创建任务
 * GET    /tasks          任务列表（分页）
 * GET    /tasks/enums    状态字典
 * GET    /tasks/:id      单个任务
 * PATCH  /tasks/:id      更新任务
 * DELETE /tasks/:id      删除任务
 */
@Controller('tasks')
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  /** 返回状态字典 + 默认状态（需登录） */
  @Get('enums')
  @UseGuards(JwtAuthGuard)
  getEnums() {
    return {
      statuses: TASK_STATUS_OPTIONS,
      defaultStatus: 'TODO' as TaskStatus,
    };
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateTaskDto) {
    return this.taskService.create(user.id, dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  findAll(@CurrentUser() user: AuthUser, @Query() query: QueryTaskDto) {
    return this.taskService.findAll(user.id, query);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.taskService.findOne(user.id, id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.taskService.update(user.id, id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.taskService.remove(user.id, id);
  }
}
