import { SkeletonBox } from "@/components/ui/SkeletonBox";
import React from "react";
import { StyleSheet, View } from "react-native";

/**
 * Full-content skeleton for the Statistics (Home) page.
 * Mirrors the StatisticsOverview layout:
 *   period filter chips → bar chart section → pie chart + category bars.
 */
export function StatisticsSkeleton() {
  return (
    <View style={styles.container}>
      {/* Period filter chips */}
      <View style={styles.section}>
        <View style={styles.chipsRow}>
          <SkeletonBox width={70} height={32} borderRadius={20} />
          <SkeletonBox width={70} height={32} borderRadius={20} />
          <SkeletonBox width={70} height={32} borderRadius={20} />
        </View>
      </View>

      {/* Chart section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <SkeletonBox width={90} height={16} borderRadius={4} />
          <SkeletonBox width={80} height={32} borderRadius={10} />
        </View>
        <SkeletonBox height={160} borderRadius={20} style={styles.fullWidth} />
      </View>

      {/* Category section */}
      <View style={styles.section}>
        <SkeletonBox width={120} height={16} borderRadius={4} />

        {/* Pie chart circle */}
        <View style={styles.pieWrapper}>
          <SkeletonBox width={160} height={160} borderRadius={80} />
        </View>

        {/* Category bars */}
        <CategoryBarSkeleton />
        <CategoryBarSkeleton />
        <CategoryBarSkeleton />
      </View>
    </View>
  );
}

/**
 * Skeleton matching the layout of CategoryBar.
 * Mirrors: accent stripe, icon 38×38, label+amount row, progress bar, percentage badge.
 */
function CategoryBarSkeleton() {
  return (
    <View style={styles.categoryBar}>
      <View style={[styles.categoryAccent]} />
      <SkeletonBox width={38} height={38} borderRadius={19} />
      <View style={styles.categoryContent}>
        <View style={styles.categoryHeader}>
          <SkeletonBox
            height={14}
            borderRadius={4}
            style={styles.categoryLabel}
          />
          <SkeletonBox width={60} height={13} borderRadius={4} />
        </View>
        <SkeletonBox height={6} borderRadius={3} style={styles.fullWidth} />
      </View>
      <SkeletonBox width={44} height={28} borderRadius={6} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "column",
    paddingVertical: 10,
    gap: 16,
  },
  section: {
    flexDirection: "column",
    gap: 12,
    marginHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  chipsRow: {
    flexDirection: "row",
    gap: 8,
  },
  fullWidth: {
    alignSelf: "stretch",
  },
  pieWrapper: {
    alignItems: "center",
    marginVertical: 8,
  },
  categoryBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingRight: 12,
    paddingLeft: 16,
    borderRadius: 14,
    marginBottom: 8,
    overflow: "hidden",
  },
  categoryAccent: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: "rgba(139, 92, 246, 0.2)",
  },
  categoryContent: {
    flex: 1,
    gap: 8,
  },
  categoryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  categoryLabel: {
    flex: 1,
  },
});
