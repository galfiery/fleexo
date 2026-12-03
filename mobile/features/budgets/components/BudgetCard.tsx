import { calculateBalance } from "@/features/expenses/utils/expenses-utils";
import { spacing } from "@/features/theme/spacing";
import { fontSize } from "@/features/theme/typography";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { withAlpha } from "@/utils/color";
import { BudgetBase } from "../dto/budget.dto";

const formatDate = (date?: string | Date | null): string => {
  if (!date) return "";
  return new Date(date).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

interface BudgetCardProps {
  budget: BudgetBase;
  currency?: string;
  onPress?: (budget: BudgetBase) => void;
}

export const BudgetCard = ({
  budget,
  currency = "€",
  onPress,
}: BudgetCardProps) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const percentage =
    budget.amount > 0 ? Math.min((budget.spent / budget.amount) * 100, 100) : 0;

  const isOver = percentage >= 100;
  const color = budget.category?.color ?? colors.primaryLight;

  const accentSolid = withAlpha(color, 1);
  const accentBg = withAlpha(color, 0.1);
  const accentBorder = withAlpha(color, 0.25);
  const accentFill = isOver ? colors.error : withAlpha(color, 0.8);

  const hasDateRange = !!budget.startDate && !!budget.endDate;
  const isLong = budget.type === "long";

  return (
    <TouchableOpacity activeOpacity={0.85} onPress={() => onPress?.(budget)}>
      <View
        style={[
          styles.card,
          { borderColor: accentBorder, backgroundColor: colors.glassBg },
        ]}
      >
        {/* Left accent stripe */}
        <View style={[styles.accentStripe, { backgroundColor: accentSolid }]} />

        {/* Header row */}
        <View style={styles.header}>
          <View style={[styles.iconContainer, { backgroundColor: accentBg }]}>
            <Text style={styles.icon}>{budget.category?.icon}</Text>
          </View>

          <View style={styles.titleBlock}>
            <Text
              style={[styles.title, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              {budget.title}
            </Text>
          </View>

          {!isLong && (
            <View style={styles.pills}>
              <View
                style={[
                  styles.pill,
                  { backgroundColor: accentBg, borderColor: accentBorder },
                ]}
              >
                <Text style={[styles.pillText, { color: accentSolid }]}>
                  {budget.frequency === "weekly" ||
                  budget.frequency === "monthly"
                    ? t(`forms.budget.${budget.frequency}`)
                    : budget.frequency}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Date range */}
        {hasDateRange && (
          <View style={styles.dateRangeRow}>
            <Text style={[styles.dateRange, { color: accentSolid }]}>
              {formatDate(budget.startDate)} → {formatDate(budget.endDate)}
            </Text>
          </View>
        )}

        {/* Progress bar */}
        <View style={styles.progressSection}>
          <View style={styles.progressBackground}>
            <View
              style={[
                styles.progressFill,
                { width: `${percentage}%`, backgroundColor: accentFill },
              ]}
            />
          </View>
        </View>

        {/* Footer row */}
        <View style={styles.footer}>
          <Text style={styles.spentText}>
            <Text style={[styles.spentAmount, { color: accentSolid }]}>
              {currency} {calculateBalance(budget.spent, 1)}
            </Text>
            <Text style={[styles.totalText, { color: colors.primary }]}>
              {" "}
              / {currency} {calculateBalance(budget.amount, 1)}
            </Text>
          </Text>

          <View
            style={[
              styles.percentageBadge,
              {
                backgroundColor: isOver ? "rgba(239,68,68,0.12)" : accentBg,
                borderColor: isOver ? "rgba(239,68,68,0.3)" : accentBorder,
              },
            ]}
          >
            <Text
              style={[
                styles.percentageText,
                { color: isOver ? colors.error : accentSolid },
              ]}
            >
              {percentage.toFixed(0)}%
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    overflow: "hidden",
    gap: spacing.md,
  },
  accentStripe: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: { fontSize: fontSize.xxl },
  titleBlock: { flex: 1, gap: 2 },
  title: {
    fontSize: fontSize.base,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  pills: { alignItems: "flex-end" },
  pill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  pillText: { fontSize: fontSize.xs, fontWeight: "600" },
  dateRangeRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  dateRange: {
    fontSize: fontSize.xs,
    fontWeight: "600",
    opacity: 0.7,
    letterSpacing: 0.2,
  },
  progressSection: { gap: 4 },
  progressBackground: {
    height: 7,
    backgroundColor: "rgba(139,92,246,0.08)",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 4 },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  spentText: { fontSize: 13 },
  spentAmount: { fontWeight: "700", letterSpacing: 0.2 },
  totalText: { fontWeight: "500", opacity: 0.7 },
  percentageBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    minWidth: 44,
    alignItems: "center",
  },
  percentageText: {
    fontSize: fontSize.sm,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
});
