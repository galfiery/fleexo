import { UserBase } from "@/features/auth/dto/user.dto";
import { CurrencyBase } from "@/features/currencies/dto/currency.dto";

export interface GroupBase {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  icon: string;
  color: string;
  members: UserBase[];
  expenses: number;
  userCredit: number;
  type: "receive" | "owe" | "settled";
  currency: CurrencyBase;
}

export interface GroupDetail {
  id: string;
  name: string;
  owner: UserBase;
  icon: string;
  color: string;
  description?: string;
  members: UserBase[];
  currency: CurrencyBase;
}
