import Avatar from "@/components/ui/Avatar";
import {
  getDisplayName,
  getInitials,
} from "@/features/auth/utils/user-display";
import { ExpenseGroupDetail } from "@/features/expenses/dto/expenses.dto";
import { calculateBalance } from "@/features/expenses/utils/expenses-utils";
import { useTheme } from "@/features/theme/useTheme";
import { ChevronRight } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

type Props = {
  expense: ExpenseGroupDetail;
  groupName: string;
  currency: string;
  isLast?: boolean;
  onPress?: () => void;
};

export function GroupExpenseRow({
  expense,
  groupName,
  currency,
  isLast = false,
  onPress,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const accentColor = expense.category?.color || "#7C3AED";
  const amountColor = expense.isIncome
    ? colors.incomeAmountText
    : colors.expenseAmountText;

  return (
    <TouchableOpacity
      style={[
        styles.container,
        !isLast && [
          styles.containerDivider,
          { borderBottomColor: colors.border },
        ],
      ]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.6}
    >
      <View style={[styles.accentStripe, { backgroundColor: accentColor }]} />

      <View
        style={[styles.iconContainer, { backgroundColor: accentColor + "1F" }]}
      >
        <Text style={styles.icon}>{expense.category?.icon}</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.header}>
          <Text
            style={[styles.label, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {expense.description}
          </Text>
          <Text style={[styles.amount, { color: amountColor }]}>
            {currency} {calculateBalance(expense.amount, 1)}
          </Text>
        </View>

        <View style={styles.meta}>
          <Avatar
            label={getInitials(expense.owner)}
            size={18}
            fontSize={8}
            style={styles.avatar}
          />
          <Text
            style={[styles.metaText, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {t("common.paidBy")}{" "}
            <Text style={[styles.metaHighlight, { color: colors.textPrimary }]}>
              {getDisplayName(expense.owner, t)}
            </Text>{" "}
            · {groupName}
          </Text>
        </View>
      </View>

      {onPress && (
        <ChevronRight
          size={16}
          color={colors.textMuted}
          style={styles.chevron}
        />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingRight: 16,
    paddingLeft: 16,
    overflow: "hidden",
  },
  containerDivider: {
    borderBottomWidth: 1,
  },
  accentStripe: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    fontSize: 18,
  },
  content: {
    flex: 1,
    gap: 6,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 0.2,
    flex: 1,
    marginRight: 8,
  },
  amount: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  avatar: {
    borderWidth: 1,
  },
  metaText: {
    fontSize: 12,
    flex: 1,
  },
  metaHighlight: {
    fontWeight: "700",
  },
  chevron: {
    marginLeft: 2,
  },
});
