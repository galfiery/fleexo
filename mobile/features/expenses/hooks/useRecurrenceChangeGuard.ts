import { useCallback } from "react";
import { useRequirePremium } from "@/features/subscription/hooks/useRequirePremium";
import { RecurrenceValue } from "../components/RecurrenceSelector";

/**
 * Starting a recurring series requires Premium (mirrors
 * RecurringTransactionsController — POST is Premium-gated). Only ever used
 * from TransactionForm's *create* mode now — an existing
 * transaction's recurrence can no longer be started, changed, paused, or
 * removed from the edit screen at all (see Expenses -> Manage recurring,
 * ManageRecurringModal.tsx), so there's no "existing series" case left to
 * guard here.
 */
export function useRecurrenceChangeGuard() {
  const { requirePremium } = useRequirePremium();

  return useCallback(
    (
      value: RecurrenceValue,
      setRecurrence: (value: RecurrenceValue) => void,
    ) => {
      if (value !== "none" && !requirePremium()) return;
      setRecurrence(value);
    },
    [requirePremium],
  );
}
