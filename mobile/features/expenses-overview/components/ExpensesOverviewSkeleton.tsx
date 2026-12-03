import { SkeletonBox } from "@/components/ui/SkeletonBox";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { StyleSheet, View } from "react-native";

/**
 * Full-content skeleton for the ExpensesOverview page.
 * Mirrors the layout:
 *   period chips → summary card → chart section → search bar → expense rows.
 */
export function ExpensesOverviewSkeleton() {
  return (
    <View style={styles.container}>
      {/* Period filter chips */}
      <View style={styles.chipsRow}>
        <SkeletonBox width={70} height={32} borderRadius={20} />
        <SkeletonBox width={70} height={32} borderRadius={20} />
        <SkeletonBox width={70} height={32} borderRadius={20} />
      </View>

      {/* Summary card (3 items) */}
      <SummaryCardSkeleton itemCount={3} />

      {/* Chart section */}
      <View style={styles.chartSection}>
        <View style={styles.chartHeader}>
          <SkeletonBox width={90} height={16} borderRadius={4} />
          <SkeletonBox width={80} height={32} borderRadius={10} />
        </View>
        <SkeletonBox height={160} borderRadius={20} style={styles.fullWidth} />
      </View>

      {/* Search bar */}
      <SkeletonBox height={44} borderRadius={12} style={styles.fullWidth} />

      {/* Expense rows */}
      <ExpenseCardSkeleton />
      <ExpenseCardSkeleton />
      <ExpenseCardSkeleton />
      <ExpenseCardSkeleton />
    </View>
  );
}

/**
 * Skeleton for a SummaryCard.
 * Mirrors: borderRadius 20, row of N items each with icon + label + value,
 * with vertical dividers between items.
 */
export function SummaryCardSkeleton({ itemCount = 3 }: { itemCount?: 2 | 3 }) {
  const { colors } = useTheme();
  const items = Array.from({ length: itemCount });

  return (
    <View
      style={[
        styles.summaryCard,
        {
          borderColor: colors.summaryCardBorder,
          backgroundColor: colors.glassAndroidFallback,
        },
      ]}
    >
      <View style={styles.summaryRow}>
        {items.map((_, i) => (
          <React.Fragment key={i}>
            <View style={styles.summaryItem}>
              <SkeletonBox width={34} height={34} borderRadius={12} />
              <SkeletonBox width={52} height={12} borderRadius={4} />
              <SkeletonBox width={70} height={12} borderRadius={4} />
            </View>
            {i < items.length - 1 && (
              <View
                style={[
                  styles.summaryDivider,
                  { backgroundColor: colors.border },
                ]}
              />
            )}
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}

/**
 * Skeleton for a single expense/income list row.
 * Mirrors: icon 40×40, description, meta text, amount.
 */
function ExpenseCardSkeleton() {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.expenseCard,
        { borderColor: colors.border, backgroundColor: colors.glassBg },
      ]}
    >
      <SkeletonBox width={40} height={40} borderRadius={20} />
      <View style={styles.expenseContent}>
        <SkeletonBox width={140} height={14} borderRadius={4} />
        <SkeletonBox width={100} height={12} borderRadius={4} />
      </View>
      <SkeletonBox width={60} height={14} borderRadius={4} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "column",
    gap: 14,
  },
  chipsRow: {
    flexDirection: "row",
    gap: 8,
  },
  summaryCard: {
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  summaryDivider: {
    width: 1,
    height: 50,
    marginHorizontal: 12,
  },
  chartSection: {
    gap: 10,
  },
  chartHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  fullWidth: {
    alignSelf: "stretch",
  },
  expenseCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    marginBottom: 2,
  },
  expenseContent: {
    flex: 1,
    gap: 6,
  },
});
