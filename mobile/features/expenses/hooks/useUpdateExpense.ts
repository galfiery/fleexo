import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import type { UpdateExpenseRequest } from "@fleexo/shared";
import ExpensesService from "../services/expenses.service";

export function useUpdateExpense() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateExpenseRequest }) =>
      ExpensesService.updateExpense(id, dto),
    trigger: "onSettled",
    invalidateKeys: staleAfter.expense,
  });

  return {
    updateExpense: mutateAsync,
    loading,
  };
}
