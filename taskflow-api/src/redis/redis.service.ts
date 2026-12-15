import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Redis } from 'ioredis';

/**
 * Redis 服务
 * - 应用启动时连接，连接失败则降级为「无缓存」模式，不阻塞主流程
 * - 业务层只调用 get / set / delByPattern，不感知连接细节
 */
@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private available = false;

  async onModuleInit() {
    const url = process.env.REDIS_URL ?? 'redis://localhost:6379';

    const client = new Redis(url, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      // 不自动重连，避免 Redis 未启动时日志刷屏
      retryStrategy: () => null,
    });

    try {
      await client.connect();
      this.client = client;
      this.available = true;
      this.logger.log('Redis connected ✅');
    } catch (error) {
      this.logger.warn(
        `Redis 连接失败，已降级为无缓存模式: ${(error as Error).message}`,
      );
      client.disconnect();
    }
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.quit();
      this.logger.log('Redis disconnected ✅');
    }
  }

  /** 读取并反序列化，未命中或不可用返回 null */
  async get<T>(key: string): Promise<T | null> {
    if (!this.client || !this.available) return null;

    const raw = await this.client.get(key);
    if (!raw) return null;

    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  /** 写入并设置过期时间（秒） */
  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    if (!this.client || !this.available) return;
    await this.client.setex(key, ttlSeconds, JSON.stringify(value));
  }

  /**
   * 按模式批量删除（使用 SCAN，避免 KEYS 阻塞）
   * 返回删除的 key 数量
   */
  async delByPattern(pattern: string): Promise<number> {
    if (!this.client || !this.available) return 0;

    let cursor = '0';
    let deleted = 0;

    do {
      const [nextCursor, keys] = await this.client.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100,
      );
      cursor = nextCursor;
      if (keys.length > 0) {
        deleted += await this.client.del(...keys);
      }
    } while (cursor !== '0');

    return deleted;
  }
}
