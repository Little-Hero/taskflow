import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * JwtAuthGuard — 用于 Controller / 方法上的登录保护
 * 用法：@UseGuards(JwtAuthGuard) 或 @Auth()（见下方快捷装饰器）
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
