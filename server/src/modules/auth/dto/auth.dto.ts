import { UserDetail } from '../../users/dto/user.dto';

export interface LoginResponseDto {
  accessToken: string;
  user: UserDetail;
}

export type RegisterResponseDto = LoginResponseDto;

/**
 * A token signed with the version the change has just set: every token
 * issued before, the one that made the request included, is revoked.
 */
export interface ChangePasswordResponseDto {
  accessToken: string;
}
