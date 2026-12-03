import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import BudgetsService from "../services/budgets.service";

export function useResumeBudget() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (id: string) => BudgetsService.resumeBudget(id),
    invalidateKeys: staleAfter.budgetStatus,
  });

  return {
    resumeBudget: mutateAsync,
    loading,
  };
}
