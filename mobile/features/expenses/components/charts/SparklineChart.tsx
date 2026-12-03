import GlassCard from "@/components/ui/GlassCard";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgGradient,
  Path,
  Stop,
} from "react-native-svg";
import { ExpensesStatistics } from "../../dto/expense-overview.dto";
import { ChartYAxis } from "./ChartYAxis";

export type SparklineChartProps = {
  expensesStatistics: ExpensesStatistics | undefined;
  currency?: string;
  chartHeight?: number;
  onBarClick?: (value: number, label: string, index: number) => void;
  ySteps?: number;
};

const POINT_WIDTH = 60;
const PAD_TOP = 14;
const PAD_BOTTOM = 10;

export default function SparklineChart({
  expensesStatistics,
  currency = "€",
  chartHeight = 130,
  onBarClick,
  ySteps = 5,
}: SparklineChartProps) {
  const { colors } = useTheme();

  if (!expensesStatistics) return null;

  const { rangePeriods, rangeExpensesTotalAmounts, rangeExpensesTotalIncomes } =
    expensesStatistics;

  const count = rangePeriods.length;
  const svgWidth = Math.max(count * POINT_WIDTH, POINT_WIDTH);
  const labelHeight = 45;
  const plotHeight = chartHeight - PAD_TOP - PAD_BOTTOM;

  const maxValue = Math.max(
    ...rangeExpensesTotalAmounts,
    ...rangeExpensesTotalIncomes,
    1,
  );

  const toX = (i: number) => i * POINT_WIDTH + POINT_WIDTH / 2;
  const toY = (value: number) => PAD_TOP + (1 - value / maxValue) * plotHeight;

  const buildLinePath = (values: number[]) =>
    values
      .map((v, i) => `${i === 0 ? "M" : "L"} ${toX(i)} ${toY(v)}`)
      .join(" ");

  const buildFillPath = (values: number[]) => {
    if (values.length === 0) return "";
    const line = buildLinePath(values);
    const bottom = chartHeight - PAD_BOTTOM;
    return `${line} L ${toX(values.length - 1)} ${bottom} L ${toX(0)} ${bottom} Z`;
  };

  const expenseLinePath = buildLinePath(rangeExpensesTotalAmounts);
  const expenseFillPath = buildFillPath(rangeExpensesTotalAmounts);
  const incomeLinePath = buildLinePath(rangeExpensesTotalIncomes);
  const incomeFillPath = buildFillPath(rangeExpensesTotalIncomes);

  return (
    <GlassCard>
      <View style={styles.inner}>
        {/* Y-axis labels */}
        <ChartYAxis
          maxValue={maxValue}
          steps={ySteps}
          height={chartHeight + 10}
          currency={currency}
        />

        {/* Scrollable chart + x-labels */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ height: chartHeight + labelHeight }}
        >
          <View style={{ width: svgWidth }}>
            {/* SVG line chart */}
            <Svg width={svgWidth} height={chartHeight}>
              <Defs>
                <SvgGradient id="expFill" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#F87171" stopOpacity="0.35" />
                  <Stop offset="100%" stopColor="#F87171" stopOpacity="0" />
                </SvgGradient>
                <SvgGradient id="incFill" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#34D399" stopOpacity="0.3" />
                  <Stop offset="100%" stopColor="#34D399" stopOpacity="0" />
                </SvgGradient>
              </Defs>

              {/* Fill areas */}
              <Path d={expenseFillPath} fill="url(#expFill)" />
              <Path d={incomeFillPath} fill="url(#incFill)" />

              {/* Lines */}
              <Path
                d={expenseLinePath}
                fill="none"
                stroke="#F87171"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d={incomeLinePath}
                fill="none"
                stroke="#34D399"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Expense data points */}
              {rangeExpensesTotalAmounts.map((v, i) => (
                <Circle
                  key={`e${i}`}
                  cx={toX(i)}
                  cy={toY(v)}
                  r={4}
                  fill="#F87171"
                  stroke={colors.pieDonutHole}
                  strokeWidth={2}
                />
              ))}

              {/* Income data points */}
              {rangeExpensesTotalIncomes.map((v, i) => (
                <Circle
                  key={`i${i}`}
                  cx={toX(i)}
                  cy={toY(v)}
                  r={4}
                  fill="#34D399"
                  stroke={colors.pieDonutHole}
                  strokeWidth={2}
                />
              ))}
            </Svg>

            {/* X-axis period labels */}
            <View style={[styles.xAxis, { height: labelHeight }]}>
              {rangePeriods.map((label, i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.xLabel, { width: POINT_WIDTH }]}
                  onPress={() =>
                    onBarClick?.(rangeExpensesTotalAmounts[i] ?? 0, label, i)
                  }
                  activeOpacity={0.7}
                >
                  <Text
                    style={[styles.xLabelText, { color: colors.primaryMuted }]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  inner: {
    flexDirection: "row",
    paddingLeft: 10,
    paddingRight: 10,
    paddingTop: 15,
  },
  xAxis: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingTop: 6,
  },
  xLabel: {
    alignItems: "center",
  },
  xLabelText: {
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
});
