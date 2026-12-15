import { Module } from '@nestjs/common';
import { TaskController } from './task.controller.js';
import { TaskService } from './task.service.js';

/**
 * TaskModule — 任务模块
 * JWT Guard 由 Controller 通过 @UseGuards 引入 AuthModule 的导出
 */
@Module({
  controllers: [TaskController],
  providers: [TaskService],
})
export class TaskModule {}
