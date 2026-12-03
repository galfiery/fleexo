import { StatisticsSkeleton } from "@/features/home/components/StatisticsSkeleton";
import { useTheme } from "@/features/theme/useTheme";
import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Euro, TrendingDown, TrendingUp } from "lucide-react-native";

import EmptyState from "@/components/ui/EmptyState";
import { SelectOption } from "@/components/ui/SelectField";
import { PeriodFilter } from "@/features/expenses-overview/components/PeriodFilter";
import { getCategoryLabel } from "@/features/expenses/utils/category-label";
import { CategoryGroup } from "@/features/expenses/components/CategoryStatsGroup";
import {
  CHART_TYPES,
  ChartToggle,
  ChartType,
} from "@/features/expenses/components/charts/ChartToggle";
import {
  ExpensesChart,
  isChartTypeAvailable,
} from "@/features/expenses/components/ExpensesCharts";
import PieChart, {
  PieChartItem,
} from "@/features/expenses/components/charts/ExpensePeriodPieChart";
import BalanceCard from "@/features/groups/components/BalanceCard";

import { UserDetail } from "@/features/auth/dto/user.dto";
import {
  ExpenseCategoryStatistics,
  ExpensesStatisticsOverview,
  StatisticsFormat,
} from "@/features/expenses/dto/expense-overview.dto";
import { Translate } from "@/types/i18n";

type Props = {
  t: Translate;
  overview: ExpensesStatisticsOverview | null;
  loadingOverview: boolean;
  loggedUser: UserDetail | null;
  format: StatisticsFormat;
  steps: number;
  setFormat: (format: StatisticsFormat) => void;
  setSteps: (steps: number) => void;
  isAllPeriods: boolean;
  setAllPeriods: () => void;
  periodOptions: SelectOption<number>[];
  hasNoExpenses: boolean;
  onCategoryPress?: (category: ExpenseCategoryStatistics) => void;
};

export const StatisticsOverview = ({
  t,
  overview,
  loadingOverview,
  loggedUser,
  format,
  steps,
  setFormat,
  setSteps,
  isAllPeriods,
  setAllPeriods,
  periodOptions,
  hasNoExpenses,
  onCategoryPress,
}: Props) => {
  const { colors } = useTheme();
  const [chartType, setChartType] = useState<ChartType>("bar");

  const availableChartTypes = useMemo(
    () => CHART_TYPES.filter((type) => isChartTypeAvailable(type, overview)),
    [overview],
  );

  // If the data changes underneath the current selection (e.g. the range
  // no longer has both incomes and expenses), fall back to a chart that's
  // actually available instead of rendering nothing.
  useEffect(() => {
    if (!availableChartTypes.includes(chartType)) {
      setChartType(availableChartTypes[0] ?? "bar");
    }
  }, [availableChartTypes, chartType]);

  const currency = loggedUser?.currency?.symbol || "€";

  const totalBalance =
    (overview?.rangeTotalIncomesAmount ?? 0) -
    (overview?.rangeTotalExpensesAmount ?? 0);

  const categoryPieData: PieChartItem[] =
    overview?.expenseCategories.map((category) => ({
      id: category.id,
      label: getCategoryLabel(category, t),
      icon: category.icon,
      value: category.totalAmount,
      color: category.color,
    })) ?? [];

  // A single expense produces a single, non-informative full-circle slice —
  // only show the breakdown once there's actually something to compare.
  const expenseCount =
    overview?.expenses.filter((e) => !e.isIncome).length ?? 0;
  const showPieChart = expenseCount >= 2;

  return (
    <View style={styles.container}>
      <View style={styles.sectionContainer}>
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
      </View>

      {!overview ? (
        loadingOverview ? (
          <StatisticsSkeleton />
        ) : null
      ) : hasNoExpenses ? (
        <ScrollView contentContainerStyle={styles.emptyStateContainer}>
          <EmptyState
            title={t("pages.expenses.emptyState.title")}
            description={t("pages.expenses.emptyState.subtitle")}
            illustration={require("../../../assets/illustrations/ill-chart-1.png")}
          />
        </ScrollView>
      ) : (
        <>
          <View style={styles.sectionContainer}>
            <BalanceCard
              currency={currency}
              items={[
                {
                  label: t("common.incomes"),
                  value: overview.rangeTotalIncomesAmount ?? 0,
                  positive: true,
                  icon: <TrendingUp size={16} color="#10b981" />,
                },
                {
                  label: t("common.expenses"),
                  value: overview.rangeTotalExpensesAmount ?? 0,
                  positive: false,
                  icon: <TrendingDown size={16} color="#ef4444" />,
                },
                {
                  label: t("common.total"),
                  value: totalBalance,
                  positive: totalBalance >= 0,
                  icon: (
                    <Euro
                      size={16}
                      color={totalBalance >= 0 ? "#10b981" : "#ef4444"}
                    />
                  ),
                },
              ]}
            />
          </View>

          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeader}>
              <Text
                style={[styles.sectionTitle, { color: colors.textPrimary }]}
              >
                {t("pages.home.byPeriod")}
              </Text>
              <ChartToggle
                chartType={chartType}
                onToggle={setChartType}
                availableTypes={availableChartTypes}
              />
            </View>
            <ExpensesChart
              overview={overview}
              currency={currency}
              chartType={chartType}
              onBarClick={() => {}}
            />
            {showPieChart && (
              <PieChart data={categoryPieData} currency={currency} />
            )}
          </View>

          <View style={styles.sectionContainer}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              {t("pages.home.byCategory")}
            </Text>
            <CategoryGroup
              categories={overview.expenseCategories}
              currency={currency}
              totalExpensesAmount={overview.rangeTotalExpensesAmount}
              onCategoryPress={onCategoryPress}
            />
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "column",
    paddingVertical: 10,
    gap: 16,
  },
  sectionContainer: {
    flexDirection: "column",
    gap: 12,
    marginHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "500",
  },
  emptyStateContainer: {
    flex: 1,
    marginTop: 8,
    flexGrow: 1,
    justifyContent: "center",
  },
});
