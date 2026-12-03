import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import RecurringTransactionsService from "../services/recurring-transactions.service";

export function useResumeRecurringTransaction() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (id: string) => RecurringTransactionsService.resume(id),
    trigger: "onSettled",
    invalidateKeys: staleAfter.recurringTransaction,
  });

  return {
    resumeRecurringTransaction: mutateAsync,
    loading,
  };
}
