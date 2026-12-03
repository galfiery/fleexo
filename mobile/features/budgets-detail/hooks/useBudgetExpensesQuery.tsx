import BudgetsService from "@/features/budgets/services/budgets.service";
import { ExpenseBase } from "@/features/expenses/dto/expenses.dto";
import { queryKeys } from "@/services/queryKeys";
import { useQuery } from "@tanstack/react-query";

export const useBudgetExpensesQuery = (budgetId?: string) => {
  return useQuery<ExpenseBase[]>({
    queryKey: queryKeys.budgetExpenses.byBudget(budgetId),
    queryFn: () => BudgetsService.getExpensesByBudget(budgetId!),
    enabled: !!budgetId,
  });
};
