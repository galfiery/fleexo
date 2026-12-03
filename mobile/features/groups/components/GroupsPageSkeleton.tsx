import { SkeletonBox } from "@/components/ui/SkeletonBox";
import { SummaryCardSkeleton } from "@/features/expenses-overview/components/ExpensesOverviewSkeleton";
import React from "react";
import { StyleSheet, View } from "react-native";
import { GroupCardSkeleton } from "./GroupCardSkeleton";

/**
 * Full-content skeleton for the Groups list page.
 * Mirrors: summary card (2 items) + 3 group card rows.
 */
export function GroupsPageSkeleton() {
  return (
    <View style={styles.container}>
      <SummaryCardSkeleton itemCount={2} />
      <View style={styles.list}>
        <GroupCardSkeleton />
        <GroupCardSkeleton />
        <GroupCardSkeleton />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "column",
    gap: 20,
  },
  list: {
    flexDirection: "column",
    gap: 12,
  },
});
