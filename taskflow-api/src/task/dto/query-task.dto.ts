import { IsOptional, IsInt, Min, Max, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { TaskStatus } from '@prisma/client';

/**
 * 任务列表查询参数（分页 + 可选状态过滤）
 */
export class QueryTaskDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page 必须是整数' })
  @Min(1, { message: 'page 最小为 1' })
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit 必须是整数' })
  @Min(1, { message: 'limit 最小为 1' })
  @Max(100, { message: 'limit 最大为 100' })
  limit?: number = 20;

  @IsOptional()
  @IsEnum(TaskStatus, { message: '状态必须是 TODO / IN_PROGRESS / DONE' })
  status?: TaskStatus;
}
