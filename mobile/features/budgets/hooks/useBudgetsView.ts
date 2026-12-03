import { useState } from "react";
import { BudgetBase } from "../dto/budget.dto";

export type FrequencyFilter = "weekly" | "monthly" | null;
export type TypeFilter = "standard" | "long" | null;

export const useBudgetsView = (budgets: BudgetBase[]) => {
  const now = new Date();

  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [frequencyFilter, setFrequencyFilter] = useState<FrequencyFilter>(null);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>(null);

  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
    setFrequencyFilter(null);
    setTypeFilter(null);
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
    setFrequencyFilter(null);
    setTypeFilter(null);
  };

  const budgetsInMonth = budgets.filter((b) => {
    const start = new Date(b.startDate);
    const end = new Date(b.endDate);
    const filterStart = new Date(selectedYear, selectedMonth, 1);
    const filterEnd = new Date(selectedYear, selectedMonth + 1, 0);
    return start <= filterEnd && end >= filterStart;
  });

  const filteredBudgets = budgetsInMonth
    .filter((b) => (frequencyFilter ? b.frequency === frequencyFilter : true))
    .filter((b) => (typeFilter ? b.type === typeFilter : true));

  const standardBudgets = filteredBudgets.filter((b) => b.type === "standard");
  const longBudgets = filteredBudgets.filter((b) => b.type === "long");

  const hasWeekly = budgetsInMonth.some((b) => b.frequency === "weekly");
  const hasMonthly = budgetsInMonth.some((b) => b.frequency === "monthly");
  const hasStandard = budgetsInMonth.some((b) => b.type === "standard");
  const hasLong = budgetsInMonth.some((b) => b.type === "long");

  return {
    selectedMonth,
    selectedYear,
    frequencyFilter,
    setFrequencyFilter,
    typeFilter,
    setTypeFilter,
    handlePrevMonth,
    handleNextMonth,
    filteredBudgets,
    standardBudgets,
    longBudgets,
    hasWeekly,
    hasMonthly,
    hasStandard,
    hasLong,
  };
};
