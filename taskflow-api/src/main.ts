import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 3000);
  const logger = new Logger('Bootstrap');

  // ===== 安全中间件 =====
  app.use(helmet());

  // ===== CORS（开发期全开放，生产期需收紧）=====
  app.enableCors();

  // ===== 全局管道：输入校验 + 类型转换 =====
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // 自动剥离 DTO 中未定义的字段
      forbidNonWhitelisted: true, // 存在非法字段时直接报错 400
      transform: true, // 自动将 query/param 转为 DTO 类型
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // ===== 全局异常过滤器 =====
  app.useGlobalFilters(new AllExceptionsFilter());

  await app.listen(port);
  logger.log(`🚀 TaskFlow API running on http://localhost:${port}`);
}

bootstrap();
