import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import { UpdateExpenseRequestDto } from "../dto/update-expense.dto";
import ExpensesService from "../services/expenses.service";

export function useUpdateExpense() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateExpenseRequestDto }) =>
      ExpensesService.updateExpense(id, dto),
    trigger: "onSettled",
    invalidateKeys: staleAfter.expense,
  });

  return {
    updateExpense: mutateAsync,
    loading,
  };
}
