import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import { CreateRecurringTransactionRequestDto } from "../dto/recurring-transaction.dto";
import RecurringTransactionsService from "../services/recurring-transactions.service";

export function useCreateRecurringTransaction() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (dto: CreateRecurringTransactionRequestDto) =>
      RecurringTransactionsService.create(dto),
    invalidateKeys: staleAfter.recurringTransaction,
  });

  return {
    createRecurringTransaction: mutateAsync,
    loading,
  };
}
