import { IsString, IsOptional, IsEnum, Length } from 'class-validator';
import { TaskStatus } from '@prisma/client';

/**
 * 创建任务 DTO
 * title 必填，status 默认 TODO
 */
export class CreateTaskDto {
  @IsString({ message: '标题不能为空' })
  @Length(1, 200, { message: '标题长度 1-200 字符' })
  title!: string;

  @IsOptional()
  @IsString()
  @Length(0, 2000, { message: '描述最多 2000 字符' })
  description?: string;

  @IsOptional()
  @IsEnum(TaskStatus, { message: '状态必须是 TODO / IN_PROGRESS / DONE' })
  status?: TaskStatus;
}
