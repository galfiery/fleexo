import { ExpenseCategoryBase } from "src/modules/expense-categories/dto/expense-category.dto";
import { CurrencyBase } from "src/modules/currencies/dto/currency.dto";
import { UserBase } from "src/modules/users/dto/user.dto";

export class ExpenseBase {
    id: string;
    description?: string;
    amount: number;
    isIncome?: boolean;
    groupId?: string;
    walletId?: string;
    walletTitle?: string;
    budgetId?: string;
    date: string;
    category: ExpenseCategoryBase;
    currency?: CurrencyBase;
    isRecurrent?: boolean;
    recurringTransactionId?: string;
    recurringFrequency?: 'daily' | 'weekly' | 'monthly';
    /** Undefined when not part of any recurring series, 'active'/'paused'
     * when it is — drives the recurring pulse-dot indicator (paused shows
     * gray and non-pulsing rather than disappearing). See
     * ExpenseMapper.resolveRecurringStatus. */
    recurringStatus?: 'active' | 'paused';
}

export class ExpenseGroupBase extends ExpenseBase {
    owner: UserBase;
    members: number;
}

export class ExpenseGroupDetail {
    id: string;
    description?: string;
    amount: number;
    isIncome?: boolean;
    date: string;
    category: ExpenseCategoryBase;
    owner: UserBase;
    groupUsers: UserBase[];
    recurringStatus?: 'active' | 'paused';
}

export class ExpenseDetail {
    id: string;
    description?: string;
    amount: number;
    date: string;
    category: ExpenseCategoryBase;
    currencyId: string;
    isIncome?: boolean;
    walletId?: string;
    budgetId?: string;
    groupId?: string;
    createdAt: Date;
    isRecurrent: boolean;
    recurringTransactionId?: string;
    recurringFrequency?: 'daily' | 'weekly' | 'monthly';
    recurringStatus?: 'active' | 'paused';
    owner: UserBase;
}