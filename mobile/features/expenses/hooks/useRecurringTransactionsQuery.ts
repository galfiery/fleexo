import { queryKeys } from "@/services/queryKeys";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import RecurringTransactionsService from "../services/recurring-transactions.service";
import { RecurringTransactionBase } from "../dto/recurring-transaction.dto";

/**
 * Source of truth for the "Manage recurring" modal (ManageRecurringModal).
 * GET /recurring-transactions has always been ungated, and the modal now
 * opens for a Standard user too (only the actions inside it — edit/pause/
 * resume/delete — are Premium-gated, via requirePremium() in the modal
 * itself), so this fetches for any logged-in user rather than only Premium
 * ones.
 */
export function useRecurringTransactionsQuery() {
  const userId = useAuthStore((state) => state.user?.id ?? null);

  return useQuery<RecurringTransactionBase[]>({
    queryKey: queryKeys.recurringTransactions.byUser(userId),
    queryFn: () => RecurringTransactionsService.getAll(),
    enabled: !!userId,
  });
}
