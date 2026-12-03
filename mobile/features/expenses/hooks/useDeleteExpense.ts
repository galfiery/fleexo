import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import ExpensesService from "../services/expenses.service";

export function useDeleteExpense() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (id: string) => ExpensesService.deleteExpense(id),
    trigger: "onSettled",
    invalidateKeys: staleAfter.expense,
  });

  return {
    deleteExpense: mutateAsync,
    loading,
  };
}
