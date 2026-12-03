import { UserBase } from "@/features/auth/dto/user.dto";

export interface GroupMember extends UserBase {
  balance: number;
}

export interface GroupOverview {
  totalExpenses: number;
  userBalance: number;
  totalExpended: number;
  members: GroupMember[];
}
