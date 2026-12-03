import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import { CreateExpenseRequestDto } from "../dto/create-expense.dto";
import ExpensesService from "../services/expenses.service";

export function useCreateExpense() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (dto: CreateExpenseRequestDto) =>
      ExpensesService.createExpense(dto),
    invalidateKeys: staleAfter.expense,
  });

  return {
    createExpense: mutateAsync,
    loading,
  };
}
