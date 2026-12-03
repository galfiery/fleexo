import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import RecurringTransactionsService from "../services/recurring-transactions.service";

export function useDeleteRecurringTransaction() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (id: string) => RecurringTransactionsService.remove(id),
    trigger: "onSettled",
    invalidateKeys: staleAfter.recurringTransaction,
  });

  return {
    deleteRecurringTransaction: mutateAsync,
    loading,
  };
}
