import { CurrencyBase } from 'src/modules/currencies/dto/currency.dto';
import { UserBase } from 'src/modules/users/dto/user.dto';

export class GroupBase {
  id: string;
  name: string;
  ownerId: string;
  icon: string;
  color: string;
  members: UserBase[];
  currency: CurrencyBase;
  expenses: number;
  userCredit: number;
  type: 'receive' | 'owe' | 'settled';
}

export class GroupDetail {
  id: string;
  name: string;
  owner: UserBase;
  description: string | null;
  currency: CurrencyBase;
  icon: string;
  color: string;
  members: UserBase[];
}

export class SplitDetail {
  ownerId: string;
  users: UserBase[];
  totalAmount: number;
}
