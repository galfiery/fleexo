import { ExpenseCategoryStatistics } from '../dto/expense-overview.dto';
import { ExpenseBase } from '../../expenses/dto/expense.dto';

export class ExpenseOverviewMapper {
  static toExpenseCategoryStatistics(
    expense: ExpenseBase,
  ): ExpenseCategoryStatistics {
    if (!expense.category) throw new Error('Expense category is required');

    const c = expense.category;

    return {
      id: c.id,
      code: c.code,
      description: c.description,
      icon: c.icon,
      color: c.color,
      isIncome: c.isIncome,
      ownerId: c.ownerId,
      walletId: c.walletId,
      totalAmount: 0,
      expenseCount: 0,
    };
  }
}
