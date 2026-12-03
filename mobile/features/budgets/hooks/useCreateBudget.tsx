import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import { CreateBudgetDto } from "../dto/budget.dto";
import BudgetsService from "../services/budgets.service";

export function useCreateBudget() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (dto: CreateBudgetDto) => BudgetsService.createBudget(dto),
    invalidateKeys: staleAfter.budget,
  });

  return {
    createBudget: mutateAsync,
    loading,
  };
}
