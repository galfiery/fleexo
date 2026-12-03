import { UserDetail } from "./user.dto";

export interface LoginRequestDto {
  email: string;
  password: string;
}

export interface RegisterRequestDto {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export interface LoginResponseDto {
  accessToken: string;
  user: UserDetail;
}

export interface RegisterResponseDto extends LoginResponseDto {}
