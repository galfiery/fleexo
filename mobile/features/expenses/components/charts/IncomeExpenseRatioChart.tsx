import GlassCard from "@/components/ui/GlassCard";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { ExpensesStatistics } from "../../dto/expense-overview.dto";
import { formatAmount } from "../../utils/expenses-utils";
import PieChart, { PieChartItem } from "./ExpensePeriodPieChart";

export type IncomeExpenseRatioChartProps = {
  expensesStatistics: ExpensesStatistics | undefined;
  currency?: string;
};

const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);

// Reuses the same donut engine as the category breakdown so this reads as
// the same visual language, just fed a 2-slice income/expense split instead
// of per-category data — with the label+value shown next to each segment
// (via renderLabel) rather than emoji-only badges, since there are only
// two, clearly distinct slices here.
export default function IncomeExpenseRatioChart({
  expensesStatistics,
  currency = "€",
}: IncomeExpenseRatioChartProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  if (!expensesStatistics) return null;

  const totalExpense = sum(expensesStatistics.rangeExpensesTotalAmounts);
  const totalIncome = sum(expensesStatistics.rangeExpensesTotalIncomes);

  const data: PieChartItem[] = [
    {
      id: "income",
      label: t("common.incomes"),
      value: totalIncome,
      color: colors.incomeAmountText,
    },
    {
      id: "expense",
      label: t("common.expenses"),
      value: totalExpense,
      color: colors.expenseAmountText,
    },
  ];

  return (
    <GlassCard>
      <View style={styles.container}>
        <PieChart
          data={data}
          currency={currency}
          size={130}
          showTotal={false}
          renderLabel={(item) => (
            <>
              <Text
                style={[styles.sliceLabel, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {item.label}
              </Text>
              <Text
                style={[styles.sliceValue, { color: item.color }]}
                numberOfLines={1}
              >
                {currency} {formatAmount(item.value)}
              </Text>
            </>
          )}
        />
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  sliceLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  sliceValue: {
    fontSize: 12,
    fontWeight: "700",
  },
});
