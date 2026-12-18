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

  // ===== CORS =====
  // 生产环境：Nginx 反代 /api → 后端，浏览器视角前后端同源（都是 http://IP/），
  // 根本没有跨域问题，所以关闭 CORS（省掉浏览器预检请求，也防被别人跨站打）。
  // 开发环境：Vite proxy 只代理 /api，浏览器直接访问 http://localhost:3000 和 http://localhost:5173
  // 时才需要 CORS —— 但我们开发用的是同源 proxy，实际这里 enableCors 主要服务于
  // curl/PowerShell 脚本、Postman 等直接打后端的工具。
  const isProd = configService.get<string>('NODE_ENV') === 'production';
  if (!isProd) {
    app.enableCors();
    logger.log('CORS enabled (development)');
  } else {
    logger.log('CORS disabled (production — Nginx reverse proxy, same origin)');
  }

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
