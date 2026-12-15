import { Global, Module } from '@nestjs/common';
import { RedisService } from './redis.service.js';

/** 全局缓存模块：任何业务模块可直接注入 RedisService */
@Global()
@Module({
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}
