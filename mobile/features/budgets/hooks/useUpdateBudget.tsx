import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import { UpdateBudgetDto } from "../dto/budget.dto";
import BudgetsService from "../services/budgets.service";

export function useUpdateBudget() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateBudgetDto }) =>
      BudgetsService.updateBudget(id, dto),
    invalidateKeys: staleAfter.budget,
  });

  return {
    updateBudget: mutateAsync,
    loading,
  };
}
