import { SkeletonBox } from "@/components/ui/SkeletonBox";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { StyleSheet, View } from "react-native";

/**
 * Skeleton placeholders for the OverviewScreen sections.
 * Mirrors: RecentGroupsSlider (RecentGroupCard), RecentGroupExpensesCard
 * (GroupExpenseRow), and ExpensesList (GroupList/ExpenseRow).
 */

export function RecentGroupsSkeleton() {
  return (
    <View style={styles.groupsRow}>
      <RecentGroupCardSkeleton />
      <RecentGroupCardSkeleton />
      <RecentGroupCardSkeleton />
    </View>
  );
}

function RecentGroupCardSkeleton() {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.groupCard,
        {
          borderColor: colors.borderCard,
          backgroundColor: colors.glassAndroidFallback,
        },
      ]}
    >
      <View style={styles.groupHeader}>
        <SkeletonBox width={40} height={40} borderRadius={20} />
        <SkeletonBox width={26} height={26} borderRadius={8} />
      </View>

      <SkeletonBox width={110} height={16} borderRadius={4} />

      <View style={styles.groupFooter}>
        <View style={styles.badgesRow}>
          <SkeletonBox width={26} height={26} borderRadius={13} />
          <SkeletonBox
            width={26}
            height={26}
            borderRadius={13}
            style={styles.avatarOverlap}
          />
          <SkeletonBox
            width={26}
            height={26}
            borderRadius={13}
            style={styles.avatarOverlap}
          />
        </View>
        <SkeletonBox width={22} height={13} borderRadius={4} />
      </View>
    </View>
  );
}

export function RecentGroupExpensesSkeleton() {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.expensesCard,
        { backgroundColor: colors.glassBg, borderColor: colors.borderCard },
      ]}
    >
      <GroupExpenseRowSkeleton isLast={false} />
      <GroupExpenseRowSkeleton isLast={false} />
      <GroupExpenseRowSkeleton isLast />
    </View>
  );
}

function GroupExpenseRowSkeleton({ isLast }: { isLast: boolean }) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.expenseRow,
        !isLast && [
          styles.expenseRowDivider,
          { borderBottomColor: colors.border },
        ],
      ]}
    >
      <SkeletonBox width={38} height={38} borderRadius={19} />
      <View style={styles.expenseRowContent}>
        <SkeletonBox width={140} height={14} borderRadius={4} />
        <SkeletonBox width={110} height={12} borderRadius={4} />
      </View>
      <SkeletonBox width={50} height={13} borderRadius={4} />
    </View>
  );
}

export function RecentExpensesSkeleton() {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.listCard,
        { backgroundColor: colors.glassBg, borderColor: colors.borderCard },
      ]}
    >
      <View
        style={[
          styles.listSectionHeader,
          {
            backgroundColor: colors.selectSearchBg,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <SkeletonBox width={80} height={11} borderRadius={4} />
        <SkeletonBox width={60} height={12} borderRadius={4} />
      </View>

      <ExpenseListRowSkeleton isLast={false} />
      <ExpenseListRowSkeleton isLast />
    </View>
  );
}

function ExpenseListRowSkeleton({ isLast }: { isLast: boolean }) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.listRow,
        !isLast && [
          styles.listRowDivider,
          { borderBottomColor: colors.border },
        ],
      ]}
    >
      <SkeletonBox width={40} height={40} borderRadius={20} />
      <View style={styles.listRowContent}>
        <SkeletonBox width={140} height={14} borderRadius={4} />
        <SkeletonBox width={90} height={12} borderRadius={4} />
      </View>
      <SkeletonBox width={60} height={14} borderRadius={4} />
    </View>
  );
}

const styles = StyleSheet.create({
  groupsRow: {
    flexDirection: "row",
    gap: 12,
  },
  groupCard: {
    width: 200,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    paddingLeft: 20,
    gap: 14,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  groupFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  badgesRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarOverlap: {
    marginLeft: -8,
  },
  expensesCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  expenseRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  expenseRowDivider: {
    borderBottomWidth: 1,
  },
  expenseRowContent: {
    flex: 1,
    gap: 6,
  },
  listCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  listSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  listRowDivider: {
    borderBottomWidth: 1,
  },
  listRowContent: {
    flex: 1,
    gap: 2,
  },
});
