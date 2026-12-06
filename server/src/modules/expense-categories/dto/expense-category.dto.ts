import { UserBase } from 'src/modules/users/dto/user.dto';
import { Wallet } from 'src/modules/wallets/entities/wallet.entity';

export class ExpenseCategoryBase {
  id: string;
  code: string;
  description: string;
  isIncome?: boolean;
  owner?: UserBase;
  wallet?: Wallet;
  ownerId?: string;
  walletId?: string;
  icon: string;
  color: string;
  // Whether this category is currently locked (see
  // ExpenseCategoriesService.isCategoryLocked) — always false for
  // system/default categories (ownerId null) and for a Premium owner's
  // own categories.
  locked?: boolean;
}
