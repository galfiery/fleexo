import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import type { CreateRecurringTransactionRequest } from "@fleexo/shared";
import RecurringTransactionsService from "../services/recurring-transactions.service";

export function useCreateRecurringTransaction() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (dto: CreateRecurringTransactionRequest) =>
      RecurringTransactionsService.create(dto),
    invalidateKeys: staleAfter.recurringTransaction,
  });

  return {
    createRecurringTransaction: mutateAsync,
    loading,
  };
}
