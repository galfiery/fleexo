import { SkeletonBox } from "@/components/ui/SkeletonBox";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { StyleSheet, View } from "react-native";

/**
 * Skeleton placeholder matching the exact layout of BudgetCard.
 * Mirrors: borderRadius 16, paddingH 16, paddingV 14, gap 12,
 * with accent stripe, icon, title, progress bar, amounts, percentage badge.
 */
export function BudgetCardSkeleton() {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.glassBg, borderColor: colors.border },
      ]}
    >
      <View style={[styles.accentStripe, { backgroundColor: colors.border }]} />

      {/* Header row */}
      <View style={styles.header}>
        <SkeletonBox width={40} height={40} borderRadius={20} />
        <SkeletonBox height={14} borderRadius={6} style={styles.titleBox} />
        <SkeletonBox width={60} height={24} borderRadius={6} />
      </View>

      {/* Progress bar */}
      <SkeletonBox height={7} borderRadius={4} style={styles.fullWidth} />

      {/* Footer row */}
      <View style={styles.footer}>
        <SkeletonBox width={120} height={13} borderRadius={4} />
        <SkeletonBox width={44} height={24} borderRadius={6} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    overflow: "hidden",
    gap: 12,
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
  titleBox: {
    flex: 1,
  },
  fullWidth: {
    alignSelf: "stretch",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
