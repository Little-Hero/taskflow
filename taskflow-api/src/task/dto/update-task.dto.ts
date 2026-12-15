import { IsString, IsOptional, IsEnum, Length } from 'class-validator';
import { TaskStatus } from '@prisma/client';

/**
 * 更新任务 DTO — 所有字段可选
 */
export class UpdateTaskDto {
  @IsOptional()
  @IsString()
  @Length(1, 200, { message: '标题长度 1-200 字符' })
  title?: string;

  @IsOptional()
  @IsString()
  @Length(0, 2000, { message: '描述最多 2000 字符' })
  description?: string;

  @IsOptional()
  @IsEnum(TaskStatus, { message: '状态必须是 TODO / IN_PROGRESS / DONE' })
  status?: TaskStatus;
}
