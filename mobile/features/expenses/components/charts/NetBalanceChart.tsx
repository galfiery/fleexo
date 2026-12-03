import GlassCard from "@/components/ui/GlassCard";
import { useTheme } from "@/features/theme/useTheme";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { useTranslation } from "react-i18next";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { ExpensesStatistics } from "../../dto/expense-overview.dto";
import { formatAmount } from "../../utils/expenses-utils";

export type NetBalanceChartProps = {
  expensesStatistics: ExpensesStatistics | undefined;
  currency?: string;
  chartHeight?: number;
  onBarClick?: (value: number, label: string, index: number) => void;
  selectedIndex?: number | null;
};

const BAR_WIDTH = 20;
const BAR_SLOT = 50;
const LABEL_PADDING = 45;

const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);

// Income and expense each get their own bar per period, diverging from a
// shared zero baseline (income up, expense down) on a *shared* scale — so
// bar height is directly comparable both within a period (which is bigger)
// and across periods (equal amounts always render as equal-length bars).
// Collapsing the two into a single net-difference bar (an earlier version
// of this chart) hid that comparison entirely: a period with income 1000 /
// expense 950 (net +50) and one with income 60 / expense 10 (net +50) would
// have rendered as identical bars despite being nowhere near the same scale
// of activity.
export default function NetBalanceChart({
  expensesStatistics,
  currency = "€",
  chartHeight = 130,
  onBarClick,
  selectedIndex = null,
}: NetBalanceChartProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  if (!expensesStatistics) return null;

  const { rangePeriods, rangeExpensesTotalAmounts, rangeExpensesTotalIncomes } =
    expensesStatistics;

  const totalIncome = sum(rangeExpensesTotalIncomes);
  const totalExpense = sum(rangeExpensesTotalAmounts);

  const maxValue = Math.max(
    ...rangeExpensesTotalAmounts,
    ...rangeExpensesTotalIncomes,
    0.01,
  );

  const halfHeight = (chartHeight - 10) / 2;

  return (
    <GlassCard>
      <View style={styles.container}>
        {/* Legend — the actual totals for the period shown, not the shared
            axis scale the bars are drawn against (those are two different
            numbers and showing the scale ceiling as if it were "the total"
            was the bug here). */}
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View
              style={[styles.dot, { backgroundColor: colors.incomeAmountText }]}
            />
            <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
              {t("common.incomes")}
            </Text>
            <Text
              style={[styles.legendValue, { color: colors.incomeAmountText }]}
            >
              {currency} {formatAmount(totalIncome)}
            </Text>
          </View>
          <View style={styles.legendItem}>
            <View
              style={[
                styles.dot,
                { backgroundColor: colors.expenseAmountText },
              ]}
            />
            <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
              {t("common.expenses")}
            </Text>
            <Text
              style={[styles.legendValue, { color: colors.expenseAmountText }]}
            >
              {currency} {formatAmount(totalExpense)}
            </Text>
          </View>
        </View>

        <View style={styles.chartRow}>
          {/* Zero-line axis, unlabeled — bar height is relative (see
              maxValue above), the legend carries the actual figures. */}
          <View style={[styles.yAxis, { height: chartHeight + 10 }]}>
            <Text style={[styles.yLabel, { color: colors.textMuted }]}>0</Text>
          </View>

          {/* Bars */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              { height: chartHeight + LABEL_PADDING },
            ]}
          >
            {rangePeriods.map((label, index) => {
              const expenseValue = rangeExpensesTotalAmounts[index] ?? 0;
              const incomeValue = rangeExpensesTotalIncomes[index] ?? 0;

              const incomeBarHeight = Math.max(
                (incomeValue / maxValue) * halfHeight,
                incomeValue > 0 ? 4 : 0,
              );
              const expenseBarHeight = Math.max(
                (expenseValue / maxValue) * halfHeight,
                expenseValue > 0 ? 4 : 0,
              );

              const isSelected = selectedIndex === index;
              const isDimmed = selectedIndex !== null && !isSelected;

              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.barWrapper, isDimmed && { opacity: 0.35 }]}
                  onPress={() =>
                    onBarClick?.(incomeValue - expenseValue, label, index)
                  }
                  activeOpacity={0.7}
                >
                  <View style={[styles.halfColumn, { height: halfHeight }]}>
                    {incomeValue > 0 && (
                      <LinearGradient
                        colors={["#059669", "#34D399"]}
                        start={{ x: 0, y: 1 }}
                        end={{ x: 0, y: 0 }}
                        style={[
                          styles.bar,
                          styles.barTop,
                          { height: incomeBarHeight },
                        ]}
                      />
                    )}
                  </View>

                  <View
                    style={[
                      styles.zeroLine,
                      { backgroundColor: colors.border },
                    ]}
                  />

                  <View style={[styles.halfColumn, { height: halfHeight }]}>
                    {expenseValue > 0 && (
                      <LinearGradient
                        colors={["#F87171", "#DC2626"]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 0, y: 1 }}
                        style={[
                          styles.bar,
                          styles.barBottom,
                          { height: expenseBarHeight },
                        ]}
                      />
                    )}
                  </View>

                  <Text
                    style={[
                      styles.label,
                      {
                        color: isSelected
                          ? colors.textPrimary
                          : colors.primaryMuted,
                      },
                      isSelected && { fontWeight: "700" },
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 10,
    paddingTop: 15,
  },
  legend: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
    marginBottom: 12,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  legendValue: {
    fontSize: 12,
    fontWeight: "700",
  },
  chartRow: {
    flexDirection: "row",
  },
  yAxis: {
    justifyContent: "center",
    marginRight: 12,
  },
  yLabel: {
    fontSize: 11,
    fontWeight: "600",
    textAlign: "right",
  },
  scrollContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingBottom: 2,
  },
  barWrapper: {
    width: BAR_SLOT,
    marginHorizontal: 6,
    alignItems: "center",
  },
  halfColumn: {
    width: BAR_WIDTH,
    alignItems: "center",
  },
  zeroLine: {
    width: BAR_SLOT,
    height: 1,
  },
  bar: {
    width: BAR_WIDTH,
    position: "absolute",
    shadowColor: "#A855F7",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  barTop: {
    bottom: 0,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  barBottom: {
    top: 0,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  label: {
    fontSize: 11,
    textAlign: "center",
    width: BAR_SLOT,
    marginTop: 8,
    minHeight: 30,
    maxHeight: 30,
    fontWeight: "600",
  },
});
