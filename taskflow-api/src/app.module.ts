import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module.js';
import { RedisModule } from './redis/redis.module.js';
import { AuthModule } from './auth/auth.module.js';
import { TaskModule } from './task/task.module.js';

/**
 * AppModule — 根模块
 * 加载所有业务模块 + 全局配置
 */
@Module({
  imports: [
    // 环境变量配置（全局可用）
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.local'],
    }),
    // Prisma（全局模块，任何地方可注入）
    PrismaModule,
    // Redis 缓存（全局模块，连接失败自动降级）
    RedisModule,
    // 认证模块
    AuthModule,
    // 任务模块
    TaskModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
