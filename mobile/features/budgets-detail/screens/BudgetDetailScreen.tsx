import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { useExpenseModal } from "@/features/expenses/hooks/useExpenseModal";
import React from "react";
import { useBudgetDetailScreen } from "../hooks/useBudgetDetailScreen";
import { BudgetDetailView } from "../views/BudgetsDetailView";

export default function BudgetDetailScreen() {
  const screen = useBudgetDetailScreen();
  const { openLockedExpense } = useExpenseModal();
  const loggedUser = useAuthStore((state) => state.user);

  if (!screen.hasBudget || !screen.budget) return null;

  return (
    // No onEditPress — budget configuration is now only editable from the
    // centralized Budgets -> Manage budgets modal (see ManageBudgetsModal),
    // not from this detail header. BudgetDetailHeader already renders its
    // "..." button conditionally, so omitting the prop removes it entirely
    // rather than leaving a second, now-nonfunctional way to reach the
    // same edit flow.
    <BudgetDetailView
      budget={screen.budget}
      groupedExpenses={screen.groupedExpenses}
      loggedUser={loggedUser}
      onExpensePress={openLockedExpense}
    />
  );
}
