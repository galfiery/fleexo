import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import RecurringTransactionsService from "../services/recurring-transactions.service";

export function usePauseRecurringTransaction() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (id: string) => RecurringTransactionsService.pause(id),
    trigger: "onSettled",
    invalidateKeys: staleAfter.recurringTransaction,
  });

  return {
    pauseRecurringTransaction: mutateAsync,
    loading,
  };
}
