import { CurrencyBase } from "@/features/currencies/dto/currency.dto";

export interface UserDetail {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  alias: string;
  plan: string;
  currency: CurrencyBase;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserBase {
  id: string;
  firstName: string;
  lastName: string;
  currency: CurrencyBase;
  alias: string;
  email: string;
}
