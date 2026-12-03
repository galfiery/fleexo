import { useTheme } from "@/features/theme/useTheme";
import { withAlpha } from "@/utils/color";
import { ChevronRight } from "lucide-react-native";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { calculateBalance } from "../utils/expenses-utils";

interface CategoryBarProps {
  icon: string;
  label: string;
  amount: number;
  percentage: number;
  color: string;
  currency?: string;
  isLast?: boolean;
  onPress?: () => void;
}

export default function CategoryBar({
  icon,
  label,
  amount,
  percentage,
  color,
  currency = "€",
  isLast = false,
  onPress,
}: CategoryBarProps) {
  const { colors } = useTheme();
  const accentColor = color || "#7C3AED";
  const accentSolid = withAlpha(accentColor, 1);
  const accentBg = withAlpha(accentColor, 0.12);
  const accentBorder = withAlpha(accentColor, 0.25);
  const accentFill = withAlpha(accentColor, 0.75);

  return (
    <TouchableOpacity
      style={[
        styles.container,
        !isLast && [
          styles.containerDivider,
          { borderBottomColor: colors.border },
        ],
      ]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.6}
    >
      {/* Accent stripe sinistra */}
      <View style={[styles.accentStripe, { backgroundColor: accentSolid }]} />

      {/* Icon */}
      <View style={[styles.iconContainer, { backgroundColor: accentBg }]}>
        <Text style={styles.icon}>{icon}</Text>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <View style={styles.header}>
          <Text
            style={[styles.label, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {label}
          </Text>
          <Text style={[styles.amount, { color: accentSolid }]}>
            {currency} {calculateBalance(amount, 1)}
          </Text>
        </View>

        {/* Progress bar */}
        <View
          style={[
            styles.progressBarBackground,
            { backgroundColor: withAlpha(accentColor, 0.1) },
          ]}
        >
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${Math.min(percentage, 100)}%`,
                backgroundColor: accentFill,
              },
            ]}
          />
        </View>
      </View>

      {/* Percentage badge */}
      <View
        style={[
          styles.percentageBadge,
          { backgroundColor: accentBg, borderColor: accentBorder },
        ]}
      >
        <Text style={[styles.percentage, { color: accentSolid }]}>
          {percentage.toFixed(0)}%
        </Text>
      </View>

      {onPress && (
        <ChevronRight
          size={18}
          color={colors.textMuted}
          style={styles.chevron}
        />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    paddingRight: 8,
    paddingLeft: 16,
    overflow: "hidden",
  },

  containerDivider: {
    borderBottomWidth: 1,
  },

  accentStripe: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },

  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },

  icon: {
    fontSize: 18,
  },

  content: {
    flex: 1,
    gap: 8,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  label: {
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 0.2,
    flex: 1,
    marginRight: 8,
  },

  amount: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.2,
  },

  progressBarBackground: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },

  progressBarFill: {
    height: "100%",
    borderRadius: 3,
  },

  percentageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    minWidth: 44,
    alignItems: "center",
  },

  percentage: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.3,
  },

  chevron: {
    marginLeft: 2,
  },
});
