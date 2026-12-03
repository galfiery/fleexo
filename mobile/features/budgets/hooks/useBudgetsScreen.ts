import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { BudgetBase } from "../dto/budget.dto";
import { useBudgets } from "./useBudgets";
import { useBudgetsView } from "./useBudgetsView";

export const useBudgetsScreen = () => {
  const { t } = useTranslation();
  const loggedUser = useAuthStore((state) => state.user);
  const router = useRouter();

  const { budgets, loading, error, reload, selectBudget } = useBudgets();
  const budgetsView = useBudgetsView(budgets);

  const handleBudgetPress = (budget: BudgetBase) => {
    selectBudget(budget);
    router.push(`/(tabs)/budgets/${budget.id}`);
  };

  const handleAddBudget = () => {
    console.log("Add budget");
  };

  return {
    t,
    loggedUser,
    budgets,
    loading,
    error,
    reload,
    budgetsView,
    handleBudgetPress,
    handleAddBudget,
  };
};
