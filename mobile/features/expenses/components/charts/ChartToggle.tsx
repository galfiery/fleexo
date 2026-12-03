import IconButton from "@/components/ui/IconButton";
import { useTheme } from "@/features/theme/useTheme";
import { BarChart2, ChartPie, Scale, TrendingUp } from "lucide-react-native";
import React from "react";
import { StyleSheet, View } from "react-native";

export type ChartType = "bar" | "sparkline" | "netBalance" | "ratio";

const OPTIONS: { type: ChartType; icon: typeof BarChart2 }[] = [
  { type: "bar", icon: BarChart2 },
  { type: "sparkline", icon: TrendingUp },
  { type: "netBalance", icon: Scale },
  { type: "ratio", icon: ChartPie },
];

export const CHART_TYPES: ChartType[] = OPTIONS.map((o) => o.type);

type ChartToggleProps = {
  chartType: ChartType;
  onToggle: (type: ChartType) => void;
  // Restricts which options are shown — used to hide the toggle for a chart
  // that has nothing meaningful to render for the current data (e.g. the
  // income/expense comparison charts when only one side has entries).
  // Defaults to showing all of them.
  availableTypes?: ChartType[];
};

export function ChartToggle({
  chartType,
  onToggle,
  availableTypes,
}: ChartToggleProps) {
  const { colors } = useTheme();
  const options = availableTypes
    ? OPTIONS.filter((o) => availableTypes.includes(o.type))
    : OPTIONS;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.glassBg, borderColor: colors.border },
      ]}
    >
      {options.map(({ type, icon: Icon }) => {
        const isActive = chartType === type;
        return (
          <IconButton
            key={type}
            style={[
              styles.button,
              isActive && {
                backgroundColor: colors.primary + "33",
                borderColor: colors.primary + "66",
              },
            ]}
            onPress={() => onToggle(type)}
            activeOpacity={0.7}
            icon={
              <Icon
                size={15}
                color={isActive ? colors.primary : colors.textMuted}
              />
            }
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    borderRadius: 10,
    borderWidth: 1,
    padding: 2,
    gap: 2,
  },
  button: {
    padding: 6,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
});
