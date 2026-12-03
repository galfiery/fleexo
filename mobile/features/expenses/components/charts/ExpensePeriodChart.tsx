import GlassCard from "@/components/ui/GlassCard";
import { useTheme } from "@/features/theme/useTheme";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { ExpensesStatistics } from "../../dto/expense-overview.dto";
import { ChartYAxis } from "./ChartYAxis";

export type ExpensePeriodChartProps = {
  expensesStatistics: ExpensesStatistics | undefined;
  currency?: string;
  chartHeight?: number;
  onBarClick?: (value: number, label: string, index: number) => void;
  ySteps?: number;
  selectedIndex?: number | null;
};

const VALUE_PADDING = 2;
const LABEL_PADDING = 45;

export default function ExpensePeriodChart({
  expensesStatistics,
  currency = "€",
  chartHeight = 130,
  onBarClick,
  ySteps = 5,
  selectedIndex = null,
}: ExpensePeriodChartProps) {
  const { colors } = useTheme();

  if (!expensesStatistics) return null;

  const { rangePeriods, rangeExpensesTotalAmounts, rangeExpensesTotalIncomes } =
    expensesStatistics;

  const maxValue = Math.max(
    ...rangeExpensesTotalAmounts,
    ...rangeExpensesTotalIncomes,
    0,
  );

  return (
    <GlassCard>
      <View style={styles.container}>
        {/* Y-axis */}
        <ChartYAxis
          maxValue={maxValue}
          steps={ySteps}
          height={chartHeight + 10}
          currency={currency}
        />

        {/* Bars */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { height: chartHeight + VALUE_PADDING + LABEL_PADDING },
          ]}
        >
          {rangePeriods.map((label, index) => {
            const expenseValue = rangeExpensesTotalAmounts[index] ?? 0;
            const incomeValue = rangeExpensesTotalIncomes[index] ?? 0;

            const expenseBarHeight =
              maxValue === 0
                ? 0
                : (expenseValue / maxValue) * (chartHeight - VALUE_PADDING);

            const incomeBarHeight =
              maxValue === 0
                ? 0
                : (incomeValue / maxValue) * (chartHeight - VALUE_PADDING);

            const isSelected = selectedIndex === index;
            const isDimmed = selectedIndex !== null && !isSelected;

            return (
              <TouchableOpacity
                key={index}
                style={[
                  styles.barWrapper,
                  { height: chartHeight + VALUE_PADDING + LABEL_PADDING },
                  isDimmed && { opacity: 0.35 },
                ]}
                onPress={() => onBarClick?.(expenseValue, label, index)}
                activeOpacity={0.7}
              >
                <View style={styles.barsRow}>
                  <LinearGradient
                    colors={["#F87171", "#DC2626"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={[
                      styles.bar,
                      { height: Math.max(expenseBarHeight, 4) },
                    ]}
                  />
                  <LinearGradient
                    colors={["#34D399", "#059669"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={[
                      styles.bar,
                      { height: Math.max(incomeBarHeight, 4) },
                    ]}
                  />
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
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    paddingLeft: 10,
    paddingRight: 10,
    paddingTop: 15,
  },
  scrollContent: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingBottom: 2,
  },
  barWrapper: {
    width: 50,
    marginHorizontal: 6,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  barsRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 6,
  },
  bar: {
    width: 16,
    borderRadius: 8,
    shadowColor: "#A855F7",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  label: {
    fontSize: 11,
    textAlign: "center",
    width: 50,
    marginTop: 8,
    minHeight: 30,
    maxHeight: 30,
    fontWeight: "600",
  },
});
