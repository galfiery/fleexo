import { UserDetail } from '../../users/dto/user.dto';

export interface LoginResponseDto {
  accessToken: string;
  user: UserDetail;
}

export type RegisterResponseDto = LoginResponseDto;
