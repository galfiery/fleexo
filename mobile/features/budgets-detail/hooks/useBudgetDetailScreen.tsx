import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { useBudgets } from "@/features/budgets/hooks/useBudgets";
import { groupExpensesByDate } from "@/features/expenses/utils/expenses-utils";
import { useTranslation } from "react-i18next";
import { useBudgetExpensesQuery } from "./useBudgetExpensesQuery";

export const useBudgetDetailScreen = () => {
  const { t } = useTranslation();
  const loggedUser = useAuthStore((state) => state.user);

  const { selectedBudget } = useBudgets();

  const { data: expenses = [], isLoading: expensesLoading } =
    useBudgetExpensesQuery(selectedBudget?.id);

  const groupedExpenses = groupExpensesByDate(expenses);

  return {
    t,
    budget: selectedBudget,
    hasBudget: !!selectedBudget,
    loggedUser,
    expenses,
    groupedExpenses,
    expensesLoading,
  };
};
