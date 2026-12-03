import { BudgetBase } from "../dto/budget.dto";
import { Budget } from "../entities/budget.entity";

export function toBudgetBase(budget: Budget, spent: number = 0): BudgetBase {
    return {
        id: budget.id,
        title: budget.title,
        amount: budget.amount,
        spent,
        frequency: budget.frequency as 'weekly' | 'monthly',
        startDate: budget.startDate,
        endDate: budget.endDate,
        type: budget.type as 'standard' | 'long',
        category: {
            id: budget.category.id,
            code: budget.category.code,
            description: budget.category.description,
            icon: budget.category.icon,
            color: budget.category.color,
        },
        walletId: budget.wallet?.id ?? budget.walletId,
        dayOfWeek: budget.dayOfWeek ?? undefined,
        dayOfMonth: budget.dayOfMonth ?? undefined,
        isActive: !!budget.isActive,
        createdAt: budget.createdAt,
        updatedAt: budget.updatedAt,
    };
}