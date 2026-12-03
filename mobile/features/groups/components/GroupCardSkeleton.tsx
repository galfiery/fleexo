import { SkeletonBox } from "@/components/ui/SkeletonBox";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { StyleSheet, View } from "react-native";

/**
 * Skeleton placeholder matching the exact layout of GroupCard.
 * Mirrors: borderRadius 20, accent stripe, icon 42×42, name, meta row,
 * divider, and balance badge.
 */
export function GroupCardSkeleton() {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          borderColor: colors.borderCard,
          backgroundColor: colors.glassAndroidFallback,
        },
      ]}
    >
      <View style={[styles.accentStripe, { backgroundColor: colors.border }]} />

      <View style={styles.inner}>
        {/* Header */}
        <View style={styles.header}>
          <SkeletonBox
            width={46}
            height={46}
            borderRadius={23}
            style={styles.iconMargin}
          />
          <View style={styles.info}>
            <SkeletonBox width={130} height={16} borderRadius={4} />
            <View style={styles.metaRow}>
              <SkeletonBox width={22} height={22} borderRadius={11} />
              <SkeletonBox
                width={22}
                height={22}
                borderRadius={11}
                style={styles.avatarOverlap}
              />
              <SkeletonBox
                width={22}
                height={22}
                borderRadius={11}
                style={styles.avatarOverlap}
              />
            </View>
          </View>
          <SkeletonBox
            width={32}
            height={32}
            borderRadius={8}
            style={styles.chevronMargin}
          />
        </View>

        {/* Divider */}
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Balance row */}
        <View style={styles.balance}>
          <SkeletonBox width={80} height={11} borderRadius={4} />
          <SkeletonBox width={90} height={28} borderRadius={8} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
  },
  accentStripe: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
  },
  inner: {
    padding: 16,
    paddingLeft: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  iconMargin: {
    marginRight: 12,
  },
  info: {
    flex: 1,
    gap: 7,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarOverlap: {
    marginLeft: -7,
  },
  chevronMargin: {
    marginLeft: 8,
  },
  divider: {
    height: 1,
    marginBottom: 14,
  },
  balance: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
