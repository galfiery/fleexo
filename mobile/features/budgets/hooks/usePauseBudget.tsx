import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import BudgetsService from "../services/budgets.service";

export function usePauseBudget() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (id: string) => BudgetsService.pauseBudget(id),
    invalidateKeys: staleAfter.budgetStatus,
  });

  return {
    pauseBudget: mutateAsync,
    loading,
  };
}
