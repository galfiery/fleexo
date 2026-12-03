import { useMemo, useState } from "react";
import { ExpenseBase } from "../dto/expenses.dto";
import { ExpenseTypeFilter } from "../types/filters";

function applyTypeFilter(
  grouped: Record<string, ExpenseBase[]>,
  filter: ExpenseTypeFilter,
): Record<string, ExpenseBase[]> {
  if (filter === "all") return grouped;

  const result: Record<string, ExpenseBase[]> = {};
  for (const [key, exps] of Object.entries(grouped)) {
    const filtered = exps.filter((e) =>
      filter === "income" ? !!e.isIncome : !e.isIncome,
    );
    if (filtered.length > 0) result[key] = filtered;
  }
  return result;
}

export function useExpenseTypeFilter(
  groupedExpenses: Record<string, ExpenseBase[]>,
) {
  const [activeFilter, setActiveFilter] = useState<ExpenseTypeFilter>("all");

  const filteredGrouped = useMemo(
    () => applyTypeFilter(groupedExpenses, activeFilter),
    [groupedExpenses, activeFilter],
  );

  return { activeFilter, setActiveFilter, filteredGrouped };
}
