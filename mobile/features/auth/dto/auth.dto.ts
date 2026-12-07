import { UserDetail } from "./user.dto";

export interface LoginResponseDto {
  accessToken: string;
  user: UserDetail;
}
