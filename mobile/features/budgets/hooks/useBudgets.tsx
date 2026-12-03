import { queryKeys } from "@/services/queryKeys";
import { useQueryClient } from "@tanstack/react-query";
import { useBudgetsQuery } from "./useBudgetsQuery";
import { useBudgetsStore } from "./useBudgetsStore";

export function useBudgets() {
  const queryClient = useQueryClient();

  const { data: budgets = [], isLoading, error } = useBudgetsQuery();
  const { selectedBudget, setSelectedBudget, clearSelectedBudget } =
    useBudgetsStore();

  const reload = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.budgets.all });
  };

  return {
    budgets,
    loading: isLoading,
    error: error instanceof Error ? error.message : null,
    selectedBudget,
    selectBudget: setSelectedBudget,
    clearSelectedBudget,
    reload,
  };
}
