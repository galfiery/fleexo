import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import type { CreateBudgetRequest } from "@fleexo/shared";
import BudgetsService from "../services/budgets.service";

export function useCreateBudget() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (dto: CreateBudgetRequest) => BudgetsService.createBudget(dto),
    invalidateKeys: staleAfter.budget,
  });

  return {
    createBudget: mutateAsync,
    loading,
  };
}
