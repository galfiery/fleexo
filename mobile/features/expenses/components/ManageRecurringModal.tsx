import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Repeat } from "lucide-react-native";

import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { useRequirePremium } from "@/features/subscription/hooks/useRequirePremium";
import { confirmDelete } from "@/utils/confirmDelete";
import { getCategoryLabel } from "@/features/expenses/utils/category-label";
import { calculateBalance } from "@/features/expenses/utils/expenses-utils";
import ManagedItemCard from "@/components/ui/ManagedItemCard";
import ManagedList from "@/components/ui/ManagedList";
import { RecurringPulseDot } from "@/components/ui/RecurringPulseDot";
import { RecurringTransactionBase } from "../dto/recurring-transaction.dto";
import { useRecurringTransactionsQuery } from "../hooks/useRecurringTransactionsQuery";
import { usePauseRecurringTransaction } from "../hooks/usePauseRecurringTransaction";
import { useResumeRecurringTransaction } from "../hooks/useResumeRecurringTransaction";
import { useDeleteRecurringTransaction } from "../hooks/useDeleteRecurringTransaction";
import { RecurringTransactionEditForm } from "./RecurringTransactionEditForm";

type Tab = "expense" | "income";

/**
 * Single centralized place to edit/pause/resume/delete an existing
 * recurring transaction (Expenses -> Manage recurring). Everything here
 * goes through the same recurring_transactions endpoints/service the
 * normal expense/income edit screen used to call directly — that screen no
 * longer touches recurring configuration at all (see TransactionForm),
 * so this is now the only UI path that does.
 *
 * The modal itself opens for a Standard user too (see BudgetsScreen) —
 * browsing an existing series is fine — but every action button below
 * (edit/pause/resume/delete) goes through requirePremium() first, which
 * swaps this modal out for the paywall instead of performing the action.
 *
 * Edit is a local view-swap (editingItem state) rather than a nested
 * useAppModal().open() call — AppModalContext has a single content slot,
 * so opening a second modal through it would just replace this one instead
 * of stacking on top of it.
 *
 * GET /recurring-transactions already returns one row per *template*, not
 * one per generated expense (see RecurringTransactionsService.
 * findAllByOwner — it queries the recurring_transactions table directly,
 * which generateOccurrences only ever reads from, never inserts into: a
 * daily series that has generated 7 expenses is still exactly one row
 * here). `dedupeById` below is a defensive belt-and-braces guarantee of
 * that invariant, not a workaround for a real duplication bug.
 */
export function ManageRecurringModal() {
  const { t } = useTranslation();
  const loggedUser = useAuthStore((state) => state.user);
  const currencySymbol = loggedUser?.currency?.symbol ?? "€";

  const { data: rawItems = [], isLoading } = useRecurringTransactionsQuery();
  const [tab, setTab] = useState<Tab>("expense");
  const [editingItem, setEditingItem] =
    useState<RecurringTransactionBase | null>(null);
  const { pauseRecurringTransaction } = usePauseRecurringTransaction();
  const { resumeRecurringTransaction } = useResumeRecurringTransaction();
  const { deleteRecurringTransaction } = useDeleteRecurringTransaction();
  const { requirePremium } = useRequirePremium();

  const items = useMemo(() => {
    const deduped = dedupeById(rawItems);
    return deduped.filter((item) =>
      tab === "income" ? item.isIncome : !item.isIncome,
    );
  }, [rawItems, tab]);

  if (editingItem) {
    return (
      <RecurringTransactionEditForm
        item={editingItem}
        onDone={() => setEditingItem(null)}
      />
    );
  }

  const handleDelete = (item: RecurringTransactionBase) => {
    if (!requirePremium()) return;
    confirmDelete({
      title: t("forms.recurringManagement.deleteConfirmTitle"),
      message: t("forms.recurringManagement.deleteConfirmMessage", {
        description:
          item.description || t("forms.recurringManagement.untitled"),
      }),
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      onConfirm: () => {
        deleteRecurringTransaction(item.id).catch(console.error);
      },
    });
  };

  return (
    <ManagedList
      tabs={[
        { value: "expense", label: t("common.expenses") },
        { value: "income", label: t("common.incomes") },
      ]}
      tab={tab}
      onTabChange={setTab}
      isLoading={isLoading}
      items={items}
      emptyText={
        tab === "income"
          ? t("forms.recurringManagement.emptyIncome")
          : t("forms.recurringManagement.emptyExpenses")
      }
      renderItem={(item) => (
        <ManagedItemCard
          key={item.id}
          translations="recurringManagement"
          icon={item.category?.icon ?? "🔁"}
          iconColor={item.category?.color}
          title={item.description || getCategoryLabel(item.category, t)}
          meta={`${currencySymbol} ${calculateBalance(item.amount, 1)} · ${t(
            `forms.recurrence.${item.frequency}`,
          )}`}
          // Pulses in color while active, gray and static while paused.
          metaRight={
            <RecurringPulseDot
              variant={item.isIncome ? "income" : "expense"}
              active={item.isActive}
            />
          }
          isActive={item.isActive}
          editIcon={Repeat}
          onEdit={() => {
            if (requirePremium()) setEditingItem(item);
          }}
          onPause={() => {
            if (!requirePremium()) return;
            pauseRecurringTransaction(item.id).catch(console.error);
          }}
          onResume={() => {
            if (!requirePremium()) return;
            resumeRecurringTransaction(item.id).catch(console.error);
          }}
          onDelete={() => handleDelete(item)}
        />
      )}
    />
  );
}

function dedupeById(
  items: RecurringTransactionBase[],
): RecurringTransactionBase[] {
  const seen = new Map<string, RecurringTransactionBase>();
  for (const item of items) {
    if (!seen.has(item.id)) seen.set(item.id, item);
  }
  return Array.from(seen.values());
}
