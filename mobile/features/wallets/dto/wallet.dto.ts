import { UserBase } from "@/features/auth/dto/user.dto";

export interface WalletBase {
  id: string;
  title: string;
  isDefault: boolean;
  owner: UserBase;
}
