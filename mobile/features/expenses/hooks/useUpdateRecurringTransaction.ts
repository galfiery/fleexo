import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import type { UpdateRecurringTransactionRequest } from "@fleexo/shared";
import RecurringTransactionsService from "../services/recurring-transactions.service";

export function useUpdateRecurringTransaction() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: ({
      id,
      dto,
    }: {
      id: string;
      dto: UpdateRecurringTransactionRequest;
    }) => RecurringTransactionsService.update(id, dto),
    trigger: "onSettled",
    invalidateKeys: staleAfter.recurringTransaction,
  });

  return {
    updateRecurringTransaction: mutateAsync,
    loading,
  };
}
