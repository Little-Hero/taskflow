import { IsEmail, IsString, MinLength, Matches } from 'class-validator';

/**
 * 注册请求 DTO
 * 密码策略：至少 8 位，包含字母和数字
 */
export class RegisterDto {
  @IsEmail({}, { message: '邮箱格式不正确' })
  email!: string;

  @IsString()
  @MinLength(8, { message: '密码至少 8 位' })
  @Matches(/[A-Za-z]/, { message: '密码必须包含至少一个字母' })
  @Matches(/\d/, { message: '密码必须包含至少一个数字' })
  password!: string;
}
