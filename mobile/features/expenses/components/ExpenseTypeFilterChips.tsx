import { FilterChips } from "@/components/ui/FilterChips";
import { Translate } from "@/types/i18n";
import React from "react";
import { ExpenseTypeFilter } from "../types/filters";

type Props = {
  t: Translate;
  activeFilter: ExpenseTypeFilter;
  onFilterChange: (filter: ExpenseTypeFilter) => void;
};

export function ExpenseTypeFilterChips({
  t,
  activeFilter,
  onFilterChange,
}: Props) {
  const filters = [
    {
      id: "all",
      label: t("common.all"),
      value: "all" as ExpenseTypeFilter,
    },
    {
      id: "expense",
      label: t("common.expenses"),
      value: "expense" as ExpenseTypeFilter,
    },
    {
      id: "income",
      label: t("common.incomes"),
      value: "income" as ExpenseTypeFilter,
    },
  ];

  return (
    <FilterChips
      filters={filters}
      activeFilter={activeFilter}
      onFilterChange={onFilterChange}
    />
  );
}
