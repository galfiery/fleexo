import { UserDetail } from 'src/modules/users/dto/user.dto';

export class LoginRequestDto {
  email: string;
  password: string;
}

export class RegisterRequestDto {
  firstName: string;
  lastName: string;
  email: string;
  googleId: string | null;
  appleId: string | null;
  password: string | null;
}

export class GoogleRegisterDto {
  email: string;
  firstName: string;
  lastName: string;
  googleId: string;
  password: null;
}

export class AppleRegisterDto {
  email: string;
  firstName: string;
  lastName: string;
  appleId: string;
  password: null;
}

export interface LoginResponseDto {
  accessToken: string;
  user: UserDetail;
}

export class ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export class ForgotPasswordDto {
  email: string;
}

export class ResetPasswordDto {
  token: string;
  newPassword: string;
}

export interface RegisterResponseDto extends LoginResponseDto {}
