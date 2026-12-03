import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { useOverviewQuery } from "@/features/expenses-overview/hooks/useExpensesOverviewQuery";
import { usePeriodSelector } from "@/features/expenses-overview/hooks/usePeriodSelector";
import { useWallet } from "@/features/wallets/hooks/useWallet";
import { useWalletExpensesQuery } from "@/features/wallets/hooks/useWalletExpensesQuery";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  BarClickHandler,
  StatisticsRangeFilter,
} from "../dto/expense-overview.dto";
import { ExpenseBase } from "../dto/expenses.dto";
import { getCategoryLabel } from "../utils/category-label";
import { formatDate, groupExpensesByDate } from "../utils/expenses-utils";

export const useExpensesScreen = () => {
  const { t, i18n } = useTranslation();

  const { selectedWallet } = useWallet();
  const loggedUser = useAuthStore((state) => state.user);

  const {
    format,
    steps,
    setFormat,
    setSteps,
    isAllPeriods,
    setAllPeriods,
    range,
    periodOptions,
  } = usePeriodSelector(
    loggedUser?.createdAt ? new Date(loggedUser.createdAt) : null,
    i18n.language,
    t,
  );

  const { data: overview = null, isLoading: loadingOverview } =
    useOverviewQuery(selectedWallet?.id ?? undefined, range);

  const { data: expenses = [] } = useWalletExpensesQuery(
    selectedWallet?.id ?? undefined,
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBarIndex, setSelectedBarIndex] = useState<number | null>(null);
  const [selectedBarRange, setSelectedBarRange] =
    useState<StatisticsRangeFilter | null>(null);

  const { data: selectedBarOverview = null } = useOverviewQuery(
    selectedWallet?.id ?? undefined,
    selectedBarRange,
  );

  // Reset bar selection whenever the period format changes
  useEffect(() => {
    setSelectedBarIndex(null);
    setSelectedBarRange(null);
  }, [format, isAllPeriods]);

  const handleBarClick: BarClickHandler = useCallback(
    (_value, _label, index) => {
      const rangeFromChart = overview?.expensesStatistics.rangeFilters[index];
      if (!rangeFromChart) return;

      // Toggle: clicking the same bar again deselects it
      if (selectedBarIndex === index) {
        setSelectedBarIndex(null);
        setSelectedBarRange(null);
      } else {
        setSelectedBarIndex(index);
        setSelectedBarRange({
          start: rangeFromChart.start ? new Date(rangeFromChart.start) : null,
          end: rangeFromChart.end ? new Date(rangeFromChart.end) : null,
          format: rangeFromChart.format,
        });
      }
    },
    [overview, selectedBarIndex],
  );

  const filteredExpenses = useMemo(() => {
    let list = overview?.expenses ?? expenses;

    if (selectedBarRange) {
      list = list.filter((exp: ExpenseBase) => {
        const d = new Date(exp.date);
        const start = selectedBarRange.start;
        const end = selectedBarRange.end;
        return (!start || d >= start) && (!end || d <= end);
      });
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((exp: ExpenseBase) => {
        if (exp.description?.toLowerCase().includes(q)) return true;
        if (String(exp.amount).includes(q)) return true;
        if (formatDate(exp.date).includes(q)) return true;
        if (exp.category?.code?.toLowerCase().includes(q)) return true;
        const categoryLabel = getCategoryLabel(exp.category, t);
        if (categoryLabel.toLowerCase().includes(q)) return true;
        return false;
      });
    }

    return list;
  }, [searchQuery, overview, expenses, selectedBarRange, t]);

  const groupedExpenses = useMemo(
    () => groupExpensesByDate(filteredExpenses),
    [filteredExpenses],
  );

  const hasNoExpenses =
    !!overview &&
    overview.expensesStatistics.rangeExpensesTotalAmounts.length === 0;

  const summaryOverview = selectedBarOverview ?? overview;

  return {
    t,
    overview,
    loadingOverview,
    summaryOverview,
    searchQuery,
    setSearchQuery,
    groupedExpenses,
    hasNoExpenses,
    format,
    steps,
    setFormat,
    setSteps,
    isAllPeriods,
    setAllPeriods,
    periodOptions,
    selectedBarIndex,
    handleBarClick,
  };
};
