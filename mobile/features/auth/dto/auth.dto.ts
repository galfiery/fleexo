import { UserDetail } from "./user.dto";

export interface LoginResponseDto {
  accessToken: string;
  user: UserDetail;
}

/**
 * What PUT /auth/change-password answers when the current password is right:
 * the change revokes every token, this device's included, so it comes with a
 * new one.
 */
export interface ChangePasswordResponseDto {
  accessToken: string;
}
