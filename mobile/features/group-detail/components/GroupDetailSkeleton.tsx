import ScreenBackground from "@/components/ui/ScreenBackground";
import { SkeletonBox } from "@/components/ui/SkeletonBox";
import { SummaryCardSkeleton } from "@/features/expenses-overview/components/ExpensesOverviewSkeleton";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Full-page skeleton for the GroupDetail screen.
 * Mirrors: custom header (back button, icon, name, members, settings),
 * share button, summary card (2 items + toggle), and expense rows.
 * Rendered directly from GroupDetailScreen while data is loading.
 */
export function GroupDetailSkeleton() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top, backgroundColor: colors.containerBg },
      ]}
    >
      <ScreenBackground />

      {/* Header skeleton — mirrors the GroupDetailHeader hero layout */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <SkeletonBox width={40} height={40} borderRadius={20} />
          <View style={styles.headerSpacer} />
          <SkeletonBox width={40} height={40} borderRadius={20} />
        </View>

        <View style={styles.headerHeroRow}>
          <SkeletonBox
            width={60}
            height={60}
            borderRadius={30}
            style={styles.headerIcon}
          />
          <View style={styles.headerText}>
            <SkeletonBox width={150} height={20} borderRadius={4} />
            <View style={styles.membersRow}>
              <SkeletonBox width={24} height={24} borderRadius={12} />
              <SkeletonBox
                width={24}
                height={24}
                borderRadius={12}
                style={styles.avatarOverlap}
              />
              <SkeletonBox
                width={24}
                height={24}
                borderRadius={12}
                style={styles.avatarOverlap}
              />
              <SkeletonBox
                width={70}
                height={12}
                borderRadius={4}
                style={styles.membersLabel}
              />
            </View>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Share / invite button placeholder */}
        <SkeletonBox height={48} borderRadius={14} style={styles.fullWidth} />

        {/* Summary card (2 items + toggle) */}
        <SummaryCardSkeleton itemCount={2} />
        <SkeletonBox height={48} borderRadius={10} style={styles.fullWidth} />

        {/* Expense rows */}
        <ExpenseRowSkeleton />
        <ExpenseRowSkeleton />
        <ExpenseRowSkeleton />
        <ExpenseRowSkeleton />
      </ScrollView>
    </View>
  );
}

function ExpenseRowSkeleton() {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.expenseRow,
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
    flex: 1,
  },
  header: {
    paddingTop: 16,
    paddingHorizontal: 24,
    paddingBottom: 20,
    gap: 16,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerSpacer: {
    flex: 1,
  },
  headerHeroRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerIcon: {
    marginRight: 14,
  },
  headerText: {
    flex: 1,
    gap: 8,
  },
  membersRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarOverlap: {
    marginLeft: -8,
  },
  membersLabel: {
    marginLeft: 8,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 24,
  },
  scrollContent: {
    paddingBottom: 80,
    gap: 16,
  },
  fullWidth: {
    alignSelf: "stretch",
  },
  expenseRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
  },
  expenseContent: {
    flex: 1,
    gap: 6,
  },
});
