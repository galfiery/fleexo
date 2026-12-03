import MemberItem from "@/components/ui/MemberItem";
import GlassCard from "@/components/ui/GlassCard";
import { calculateBalance } from "@/features/expenses/utils/expenses-utils";
import { GroupMember } from "@/features/groups/dto/group-overview.dto";
import { AppColors } from "@/features/theme/colors";
import { useTheme } from "@/features/theme/useTheme";
import {
  ChevronDown,
  ChevronUp,
  TrendingDown,
  TrendingUp,
} from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export interface SummaryItem {
  label?: string;
  value?: string | number;
  positive?: boolean;
  icon?: React.ReactNode;
}

interface BalanceCardProps {
  items?: SummaryItem[];
  members?: GroupMember[];
  currency?: string;
  showToggle?: boolean;
  showValues?: boolean;
  onToggle?: () => void;
  toggleLabel?: { show?: string; hide?: string };
}

function getAmountColors(positive: boolean | undefined, colors: AppColors) {
  if (positive === undefined) {
    return { text: colors.summaryValueNeutral, chipBg: colors.headerActionBg };
  }
  return positive
    ? { text: colors.incomeAmountText, chipBg: colors.incomeCardBg }
    : { text: colors.expenseAmountText, chipBg: colors.expenseCardBg };
}

export default function BalanceCard({
  items = [],
  members,
  currency = "€",
  showToggle = false,
  showValues = true,
  onToggle,
  toggleLabel,
}: BalanceCardProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const membersList = showValues ? (members ?? []) : [];
  const showMembers = membersList.length > 0;
  const isEmpty = items.length === 0 && !showMembers;

  const getMemberTone = (balance: number) => {
    const { text } = getAmountColors(
      balance === 0 ? undefined : balance > 0,
      colors,
    );
    if (balance > 0) {
      return {
        color: text,
        label: t("pages.groups.membersBalances.toReceive"),
        icon: <TrendingUp size={14} color={"#10b981"} />,
      };
    }
    if (balance < 0) {
      return {
        color: text,
        label: t("pages.groups.membersBalances.toGive"),
        icon: <TrendingDown size={14} color={colors.expenseAmountText} />,
      };
    }
    return {
      color: text,
      label: t("pages.groups.membersBalances.settled"),
      icon: null,
    };
  };

  return (
    <GlassCard
      style={[styles.cardWrapper, { borderColor: colors.summaryCardBorder }]}
      overlayColor={colors.summaryGlassBg}
    >
      {isEmpty ? (
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          {t("common.noData") || "No data"}
        </Text>
      ) : (
        <>
          {items.length > 0 && (
            <View style={styles.row}>
              {items.map((item, index) => {
                const { text: valueColor, chipBg: iconBg } = getAmountColors(
                  item.positive,
                  colors,
                );

                return (
                  <React.Fragment key={index}>
                    <View style={styles.item}>
                      {item.icon && (
                        <View
                          style={[
                            styles.iconContainer,
                            { backgroundColor: iconBg },
                          ]}
                        >
                          {item.icon}
                        </View>
                      )}
                      <Text
                        style={[
                          styles.label,
                          { color: colors.summaryLabelText },
                        ]}
                      >
                        {item.label ??
                          t("cards.summaryCard.unknown") ??
                          "Unknown"}
                      </Text>
                      {showValues ? (
                        <Text style={[styles.value, { color: valueColor }]}>
                          {currency}{" "}
                          {calculateBalance((item.value || 0) as number, 1)}
                        </Text>
                      ) : (
                        <Text
                          style={[
                            styles.valueHidden,
                            { color: colors.textMuted },
                          ]}
                        >
                          ••••
                        </Text>
                      )}
                    </View>
                    {index < items.length - 1 && (
                      <View
                        style={[
                          styles.divider,
                          { backgroundColor: colors.border },
                        ]}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </View>
          )}

          {showMembers && (
            <View
              style={[
                styles.membersSection,
                items.length > 0 && [
                  styles.membersSectionDivider,
                  { borderTopColor: colors.border },
                ],
              ]}
            >
              <Text
                style={[
                  styles.membersTitle,
                  { color: colors.summaryLabelText },
                ]}
              >
                {t("pages.groups.membersBalances.title")}
              </Text>

              {membersList.map((member, index) => {
                const tone = getMemberTone(member.balance || 0);
                return (
                  <MemberItem
                    key={member.id}
                    member={member}
                    isLast={index === membersList.length - 1}
                    rightContent={
                      <View style={styles.memberBalance}>
                        <View style={styles.memberBalanceRow}>
                          {tone.icon}
                          <Text
                            style={[
                              styles.memberBalanceAmount,
                              { color: tone.color },
                            ]}
                          >
                            {currency}{" "}
                            {calculateBalance(member.balance || 0, 1)}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.memberBalanceLabel,
                            { color: colors.textMuted },
                          ]}
                        >
                          {tone.label}
                        </Text>
                      </View>
                    }
                  />
                );
              })}
            </View>
          )}

          {showToggle && onToggle && (
            <TouchableOpacity
              style={[
                styles.toggleButton,
                {
                  backgroundColor: colors.summaryToggleBg,
                  borderColor: colors.summaryToggleBorder,
                },
              ]}
              onPress={onToggle}
              activeOpacity={0.7}
            >
              <Text
                style={[styles.toggleText, { color: colors.summaryToggleText }]}
              >
                {showValues
                  ? (toggleLabel?.hide ?? t("cards.summaryCard.hideBalances"))
                  : (toggleLabel?.show ?? t("cards.summaryCard.showBalances"))}
              </Text>
              {showValues ? (
                <ChevronUp size={16} color={colors.summaryToggleText} />
              ) : (
                <ChevronDown size={16} color={colors.summaryToggleText} />
              )}
            </TouchableOpacity>
          )}
        </>
      )}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  cardWrapper: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: "#A855F7",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
  },

  item: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },

  iconContainer: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },

  divider: {
    width: 1,
    height: 50,
    marginHorizontal: 12,
  },

  label: {
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },

  value: {
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
    letterSpacing: 0.2,
  },

  valueHidden: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 2,
  },

  membersSection: {
    marginTop: 6,
    gap: 2,
  },

  membersSectionDivider: {
    borderTopWidth: 1,
    paddingTop: 14,
    marginTop: 14,
  },

  membersTitle: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },

  memberBalance: {
    alignItems: "flex-end",
  },

  memberBalanceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  memberBalanceAmount: {
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.2,
  },

  memberBalanceLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    fontWeight: "600",
    letterSpacing: 0.3,
  },

  toggleButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 16,
    borderRadius: 10,
    gap: 8,
    borderWidth: 1,
  },

  toggleText: {
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 0.3,
  },

  emptyText: {
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
    paddingVertical: 20,
    letterSpacing: 0.2,
  },
});
