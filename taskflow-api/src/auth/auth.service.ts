import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';

/**
 * AuthService — 认证核心业务逻辑
 * 负责：用户注册、登录、JWT 签发
 */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * 用户注册
   * —— bcrypt 哈希密码，邮箱唯一校验
   */
  async register(dto: RegisterDto) {
    // 1. 检查邮箱是否已存在
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('该邮箱已被注册');
    }

    // 2. 哈希密码（注意：dotenv 读出的都是字符串，必须转数字）
    const rounds = Number(this.configService.get('BCRYPT_ROUNDS', 10));
    const passwordHash = await bcrypt.hash(dto.password, rounds);

    // 3. 创建用户
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
      },
      select: { id: true, email: true, createdAt: true },
    });

    this.logger.log(`新用户注册: ${dto.email}`);
    return user;
  }

  /**
   * 用户登录
   * —— 校验邮箱密码，签发 JWT
   */
  async login(dto: LoginDto) {
    // 1. 根据邮箱查用户
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user) {
      throw new UnauthorizedException('邮箱或密码错误');
    }

    // 2. 校验密码（恒定时间比较，防时序攻击）
    const isValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('邮箱或密码错误');
    }

    // 3. 签发 JWT（payload 只放 id 和 email，不放密码等敏感信息）
    const payload = { sub: user.id, email: user.email };
    const accessToken = this.jwtService.sign(payload);

    this.logger.log(`用户登录: ${dto.email}`);
    return {
      access_token: accessToken,
      user: {
        id: user.id,
        email: user.email,
      },
    };
  }

  /**
   * 获取当前用户信息（需 JWT）
   */
  async getCurrentUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, createdAt: true },
    });
    if (!user) {
      throw new UnauthorizedException('用户不存在');
    }
    return user;
  }
}
