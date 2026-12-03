import GlassCard from "@/components/ui/GlassCard";
import { calculateBalance } from "@/features/expenses/utils/expenses-utils";
import { useTheme } from "@/features/theme/useTheme";
import { useRouter } from "expo-router";
import { ChevronRight, Receipt } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { GroupBase } from "../dto/group.dto";
import { MemberAvatarStack } from "./MemberAvatarStack";

interface GroupCardProps {
  group: GroupBase;
  currency: string;
  onPress?: (group: GroupBase) => void;
}

export default function GroupCard({
  group,
  currency,
  onPress,
}: GroupCardProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const { colors } = useTheme();

  const getBalanceColor = () => {
    if (group.type === "receive") return "#16a34a";
    if (group.type === "owe") return "#dc2626";
    return "rgba(80, 60, 120, 0.45)";
  };

  const getBalanceBg = () => {
    if (group.type === "receive") return "rgba(22, 163, 74, 0.1)";
    if (group.type === "owe") return "rgba(220, 38, 38, 0.1)";
    return colors.glassBg;
  };

  const getBalanceBorder = () => {
    if (group.type === "receive") return "rgba(22, 163, 74, 0.25)";
    if (group.type === "owe") return "rgba(220, 38, 38, 0.25)";
    return colors.border;
  };

  const getBalanceText = () => {
    if (group.type === "settled") return t("pages.groups.card.settled");
    return `${currency} ${calculateBalance(group.userCredit, 1)}`;
  };

  const getBalanceLabel = () => {
    if (group.type === "receive")
      return t("pages.groups.card.youShouldReceive");
    if (group.type === "owe") return t("pages.groups.card.youShouldGive");
    return t("pages.groups.card.status");
  };

  const handleCardPress = () => {
    if (onPress) {
      onPress(group);
      router.push(`/groups/${group.id}`);
    }
  };

  const members = group.members ?? [];

  return (
    <View style={styles.cardWrapper}>
      <TouchableOpacity onPress={handleCardPress} activeOpacity={0.8}>
        <GlassCard>
          {/* Accent stripe sinistra con il colore del gruppo */}
          <View
            style={[styles.accentStripe, { backgroundColor: group.color }]}
          />

          <View style={styles.inner}>
            {/* Header */}
            <View style={styles.header}>
              {/* Icon con il colore del gruppo come sfondo, con glow */}
              <View
                style={[
                  styles.iconContainer,
                  {
                    backgroundColor: group.color + "33",
                    shadowColor: group.color,
                  },
                ]}
              >
                <Text style={styles.icon}>{group.icon}</Text>
              </View>

              <View style={styles.info}>
                <Text
                  style={[styles.name, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {group.name}
                </Text>

                <View style={styles.meta}>
                  <MemberAvatarStack members={members} max={3} size={22} />
                  {group.expenses > 0 && (
                    <View style={styles.expensesChip}>
                      <Receipt size={11} color={colors.textSecondary} />
                      <Text
                        style={[
                          styles.expensesChipText,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {group.expenses}
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              <View
                style={[
                  styles.chevronContainer,
                  { backgroundColor: colors.headerActionBg },
                ]}
              >
                <ChevronRight size={18} color={colors.textMuted} />
              </View>
            </View>

            {/* Divider */}
            <View style={styles.divider} />

            {/* Balance */}
            <View style={styles.balance}>
              <Text style={[styles.balanceLabel, { color: colors.textMuted }]}>
                {getBalanceLabel()}
              </Text>
              <View
                style={[
                  styles.balanceBadge,
                  {
                    backgroundColor: getBalanceBg(),
                    borderColor: getBalanceBorder(),
                  },
                ]}
              >
                <Text
                  style={[styles.balanceAmount, { color: getBalanceColor() }]}
                >
                  {getBalanceText()}
                </Text>
              </View>
            </View>
          </View>
        </GlassCard>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  cardWrapper: {
    borderRadius: 20,
    shadowColor: "#A855F7",
  },

  // Stripe colorata a sinistra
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

  iconContainer: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 3,
  },

  icon: {
    fontSize: 21,
  },

  info: {
    flex: 1,
    gap: 7,
  },

  name: {
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: 0.2,
  },

  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  expensesChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  expensesChipText: {
    fontSize: 12,
    fontWeight: "600",
  },

  chevronContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  divider: {
    height: 1,
    backgroundColor: "rgba(139, 92, 246, 0.08)",
    marginBottom: 14,
  },

  balance: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  balanceLabel: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },

  balanceBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    alignSelf: "flex-start",
  },

  balanceAmount: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
});
