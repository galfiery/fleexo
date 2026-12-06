import { UserDetail } from 'src/modules/users/dto/user.dto';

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

export type RegisterResponseDto = LoginResponseDto;
