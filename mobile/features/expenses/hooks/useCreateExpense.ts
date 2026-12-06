import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import type { CreateExpenseRequest } from "@fleexo/shared";
import ExpensesService from "../services/expenses.service";

export function useCreateExpense() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (dto: CreateExpenseRequest) =>
      ExpensesService.createExpense(dto),
    invalidateKeys: staleAfter.expense,
  });

  return {
    createExpense: mutateAsync,
    loading,
  };
}
