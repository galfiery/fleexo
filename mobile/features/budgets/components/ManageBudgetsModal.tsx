import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pencil } from "lucide-react-native";

import ManagedItemCard from "@/components/ui/ManagedItemCard";
import ManagedList from "@/components/ui/ManagedList";
import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { confirmDelete } from "@/utils/confirmDelete";
import { calculateBalance } from "@/features/expenses/utils/expenses-utils";
import { BudgetBase } from "../dto/budget.dto";
import { useBudgets } from "../hooks/useBudgets";
import { useBudgetsActions } from "../hooks/useBudgetsActions";
import { usePauseBudget } from "../hooks/usePauseBudget";
import { useResumeBudget } from "../hooks/useResumeBudget";
import { useDeleteBudget } from "../hooks/useDeleteBudget";
import { selectLatestBudgetPerSeries } from "../utils/budget-utils";

type Tab = "standard" | "long";

/**
 * Single centralized place to edit/pause/resume/delete an existing budget
 * (Budgets -> Manage budgets). Edit reuses BudgetForm exactly as opened
 * today (openEditBudgetModal, via useAppModal — a single-slot modal, so
 * this replaces the current modal content the same way opening it from the
 * budget detail header used to), rather than duplicating any of its form
 * logic. The budget detail header no longer offers that same edit action —
 * this is now the only place it's reachable from.
 *
 * Unlike recurring transactions (one row per template, never duplicated),
 * a standard budget's period renews into a brand new `budgets` row every
 * time it expires (see BudgetsService.maybeRenewBudget) — GET /budgets
 * returns every one of those rows ever created, with no month filter. The
 * main Budgets screen never shows this because it filters to whichever
 * month is currently being browsed (useBudgetsView); this list has no such
 * filter, so it needs its own answer — selectLatestBudgetPerSeries keeps
 * exactly one row per recurring series (current period, or most recent if
 * paused) instead of one per historical period.
 *
 * Split into Standard (short-term, period-renewing) / Long-term tabs, same
 * pattern as ManageRecurringModal's Expenses/Income split — a flat list
 * mixed budgets whose "period" means completely different things (weekly/
 * monthly renewal vs. a single fixed date range) into one confusing list.
 */
export function ManageBudgetsModal() {
  const { t } = useTranslation();
  const loggedUser = useAuthStore((state) => state.user);
  const currencySymbol = loggedUser?.currency?.symbol ?? "€";

  const { budgets: rawItems, loading: isLoading } = useBudgets();
  const [tab, setTab] = useState<Tab>("standard");
  const allItems = useMemo(
    () => selectLatestBudgetPerSeries(rawItems),
    [rawItems],
  );
  const items = useMemo(
    () => allItems.filter((item) => item.type === tab),
    [allItems, tab],
  );
  // Passing { t } so openEditBudgetModal's title is translated — it falls
  // back to an untranslated string when called without a `screen` object.
  const { openEditBudgetModal } = useBudgetsActions({ t });
  const { pauseBudget } = usePauseBudget();
  const { resumeBudget } = useResumeBudget();
  const { deleteBudget } = useDeleteBudget();

  const handleDelete = (item: BudgetBase) => {
    confirmDelete({
      title: t("forms.budgetManagement.deleteConfirmTitle"),
      message: t("forms.budgetManagement.deleteConfirmMessage", {
        title: item.title,
      }),
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      onConfirm: () => {
        deleteBudget(item.id).catch(console.error);
      },
    });
  };

  return (
    <ManagedList
      tabs={[
        { value: "standard", label: t("forms.budget.typeStandard") },
        { value: "long", label: t("forms.budget.typeLong") },
      ]}
      tab={tab}
      onTabChange={setTab}
      isLoading={isLoading}
      items={items}
      emptyText={
        tab === "long"
          ? t("forms.budgetManagement.emptyLong")
          : t("forms.budgetManagement.emptyStandard")
      }
      renderItem={(item) => (
        <ManagedItemCard
          key={item.id}
          translations="budgetManagement"
          icon={item.category?.icon ?? "💰"}
          iconColor={item.category?.color}
          title={item.title}
          meta={`${currencySymbol} ${calculateBalance(item.amount, 1)} · ${
            item.type === "long"
              ? t("forms.budget.typeLong")
              : t(`forms.budget.${item.frequency}`)
          }`}
          isActive={item.isActive}
          editIcon={Pencil}
          onEdit={() => openEditBudgetModal(item)}
          onPause={() => pauseBudget(item.id).catch(console.error)}
          onResume={() => resumeBudget(item.id).catch(console.error)}
          onDelete={() => handleDelete(item)}
        />
      )}
    />
  );
}
