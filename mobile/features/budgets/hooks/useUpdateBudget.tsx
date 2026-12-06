import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import type { UpdateBudgetRequest } from "@fleexo/shared";
import BudgetsService from "../services/budgets.service";

export function useUpdateBudget() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateBudgetRequest }) =>
      BudgetsService.updateBudget(id, dto),
    invalidateKeys: staleAfter.budget,
  });

  return {
    updateBudget: mutateAsync,
    loading,
  };
}
