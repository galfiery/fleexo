import { UserBase } from "src/modules/users/dto/user.dto";
import { Wallet } from "src/modules/wallets/entities/wallet.entity";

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

import { Type } from 'class-transformer';
import { IsArray, ValidateNested } from 'class-validator';
import { CreateExpenseCategoryRequestDto } from "./create-expense-category.dto";

export class SyncExpenseCategoryItemDto extends CreateExpenseCategoryRequestDto {
  id: string;
  deleted?: boolean;
  __isNew?: boolean;
}

export class SyncExpenseCategoriesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SyncExpenseCategoryItemDto)
  categories: SyncExpenseCategoryItemDto[];
}