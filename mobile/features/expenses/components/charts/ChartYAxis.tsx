import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

type ChartYAxisProps = {
  maxValue: number;
  steps: number;
  height: number;
  currency: string;
};

export function ChartYAxis({
  maxValue,
  steps,
  height,
  currency,
}: ChartYAxisProps) {
  const { colors } = useTheme();
  const stepValue = maxValue / steps;
  const labels = Array.from({ length: steps + 1 }, (_, i) =>
    Math.round(i * stepValue),
  ).reverse();

  return (
    <View style={[styles.yAxis, { height }]}>
      {labels.map((val, i) => (
        <Text key={i} style={[styles.yLabel, { color: colors.primaryMuted }]}>
          {currency} {val}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  yAxis: {
    justifyContent: "space-between",
    marginRight: 12,
  },
  yLabel: {
    fontSize: 11,
    fontWeight: "600",
    textAlign: "right",
  },
});
