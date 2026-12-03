import EmptyState from "@/components/ui/EmptyState";
import SearchBar from "@/components/ui/Searchbar";
import { SelectOption } from "@/components/ui/SelectField";
import { UserDetail } from "@/features/auth/dto/user.dto";
import { ExpensesList } from "@/features/expenses/components/ExpensesList";
import { ExpenseTypeFilterChips } from "@/features/expenses/components/ExpenseTypeFilterChips";
import {
  BarClickHandler,
  ExpensesStatisticsOverview,
  StatisticsFormat,
} from "@/features/expenses/dto/expense-overview.dto";
import { ExpenseBase } from "@/features/expenses/dto/expenses.dto";
import { useExpenseTypeFilter } from "@/features/expenses/hooks/useExpenseTypeFilter";
import { Translate } from "@/types/i18n";
import React from "react";
import { StyleSheet, View } from "react-native";
import { PeriodFilter } from "./PeriodFilter";

type Props = {
  t: Translate;
  overview: ExpensesStatisticsOverview | null;
  summaryOverview: ExpensesStatisticsOverview | null;
  format: StatisticsFormat;
  steps: number;
  setFormat: (format: StatisticsFormat) => void;
  setSteps: (steps: number) => void;
  isAllPeriods: boolean;
  setAllPeriods: () => void;
  periodOptions: SelectOption<number>[];
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  loggedUser: UserDetail | null;
  onBarClick: BarClickHandler;
  selectedBarIndex?: number | null;
  groupedExpenses: Record<string, ExpenseBase[]>;
  onExpensePress: (exp: ExpenseBase) => void;
  hasNoExpenses: boolean;
};

export const ExpensesOverview = ({
  t,
  format,
  steps,
  setFormat,
  setSteps,
  isAllPeriods,
  setAllPeriods,
  periodOptions,
  searchQuery,
  setSearchQuery,
  loggedUser,
  groupedExpenses,
  onExpensePress,
  hasNoExpenses,
}: Props) => {
  const { activeFilter, setActiveFilter, filteredGrouped } =
    useExpenseTypeFilter(groupedExpenses);

  return (
    <View style={styles.container}>
      <View style={styles.filtersContainer}>
        <PeriodFilter
          t={t}
          format={format}
          steps={steps}
          setFormat={setFormat}
          setSteps={setSteps}
          isAllPeriods={isAllPeriods}
          setAllPeriods={setAllPeriods}
          periodOptions={periodOptions}
        />

        {/* Search */}
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={t("pages.expenses.searchPlaceholder")}
        />

        {/* Type filter */}
        <ExpenseTypeFilterChips
          t={t}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
        />
      </View>

      {/* List */}
      {hasNoExpenses ? (
        <EmptyState
          title={t("pages.expenses.emptyState.title")}
          description={t("pages.expenses.emptyState.subtitle")}
          illustration={require("../../../assets/illustrations/ill-hand-1.png")}
        />
      ) : (
        <ExpensesList
          groupedExpenses={filteredGrouped}
          t={t}
          currency={loggedUser?.currency?.symbol}
          onExpensePress={onExpensePress}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "column",
    gap: 14,
  },
  filtersContainer: {
    flexDirection: "column",
    gap: 12,
  },
});
