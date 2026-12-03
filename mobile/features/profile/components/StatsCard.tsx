import GlassCard from "@/components/ui/GlassCard";
import { SkeletonBox } from "@/components/ui/SkeletonBox";
import { ExpensesStatisticsOverview } from "@/features/expenses/dto/expense-overview.dto";
import { calculateBalance } from "@/features/expenses/utils/expenses-utils";
import { GroupBase } from "@/features/groups/dto/group.dto";
import { useTheme } from "@/features/theme/useTheme";
import { t } from "i18next";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

interface StatsCardProps {
  stats: ExpensesStatisticsOverview;
  currency: string;
  groups: GroupBase[];
}

export default function StatsCard({
  stats,
  currency = "€",
  groups,
}: StatsCardProps) {
  const { colors } = useTheme();

  return (
    <GlassCard style={styles.container}>
      {/* TOTAL SPENT */}
      <View style={styles.statItem}>
        <Text style={[styles.statValue, { color: colors.textPrimary }]}>
          {currency} {calculateBalance(stats.rangeTotalExpensesAmount, 1)}
        </Text>
        <Text style={[styles.statLabel, { color: colors.textMuted }]}>
          {t("pages.profile.stats.totalSpent")}
        </Text>
      </View>

      {/* Divider */}
      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      {/* GROUPS */}
      <View style={styles.statItem}>
        <Text style={[styles.statValue, { color: colors.textPrimary }]}>
          {groups.length}
        </Text>
        <Text style={[styles.statLabel, { color: colors.textMuted }]}>
          {t("pages.profile.stats.activeGroups")}
        </Text>
      </View>
    </GlassCard>
  );
}

/** Placeholder sharing StatsCard's layout, so nothing shifts once data arrives. */
export function StatsCardSkeleton() {
  const { colors } = useTheme();

  return (
    <GlassCard style={styles.container}>
      <View style={styles.statItem}>
        <SkeletonBox width={90} height={24} borderRadius={6} />
        <SkeletonBox width={80} height={14} borderRadius={4} />
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.statItem}>
        <SkeletonBox width={36} height={24} borderRadius={6} />
        <SkeletonBox width={80} height={14} borderRadius={4} />
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 20,
    alignItems: "center",
  },

  statItem: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },

  statValue: {
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: 0.2,
  },

  statLabel: {
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },

  divider: {
    width: 1,
    height: 50,
    marginHorizontal: 12,
  },
});
