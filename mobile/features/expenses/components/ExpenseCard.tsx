import { RecurringPulseDot } from "@/components/ui/RecurringPulseDot";
import { RecurringStatusBadge } from "@/components/ui/RecurringStatusBadge";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ExpenseBase, ExpenseGroupDetail } from "../dto/expenses.dto";
import { getCategoryLabel } from "../utils/category-label";
import { calculateBalance, formatDate } from "../utils/expenses-utils";

interface ExpenseCardProps {
  expense: ExpenseBase | ExpenseGroupDetail;
  currency?: string;
  onPress?: (expense: ExpenseBase | ExpenseGroupDetail) => void;
}

export default function ExpenseCard({
  expense,
  currency = "€",
  onPress,
}: ExpenseCardProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const handleCardPress = () => {
    if (onPress) {
      onPress(expense);
    }
  };

  const isIncome = !!expense.isIncome;
  const recurringStatus = expense.recurringStatus;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: isIncome
            ? colors.incomeCardBg
            : colors.expenseCardBg,
          borderColor: isIncome
            ? colors.incomeCardBorder
            : colors.expenseCardBorder,
        },
      ]}
      onPress={handleCardPress}
      disabled={!onPress}
    >
      <View style={styles.content}>
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: expense?.category?.color },
          ]}
        >
          <Text style={styles.icon}>{expense?.category?.icon}</Text>
        </View>

        <View style={styles.details}>
          <View style={styles.expenseInfosContainer}>
            <Text
              style={[
                styles.description,
                { color: colors.expenseDescriptionText },
              ]}
              numberOfLines={1}
            >
              {expense.description}
            </Text>
            <Text style={[styles.meta, { color: colors.expenseMetaText }]}>
              {formatDate(expense.date)} •{" "}
              {getCategoryLabel(expense.category, t)}
            </Text>
          </View>

          <Text
            style={[
              styles.amount,
              {
                color: isIncome
                  ? colors.incomeAmountText
                  : colors.expenseAmountText,
              },
            ]}
          >
            {currency} {calculateBalance(expense.amount, 1)}
          </Text>
        </View>
      </View>

      {!!recurringStatus && (
        <View
          style={[styles.recurringFooter, { borderTopColor: colors.border }]}
        >
          <RecurringPulseDot
            variant={isIncome ? "income" : "expense"}
            active={recurringStatus === "active"}
          />
          <RecurringStatusBadge
            active={recurringStatus === "active"}
            style={styles.statusBadge}
          />
        </View>
      )}
    </TouchableOpacity>
  );
}

export const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  icon: {
    fontSize: 18,
  },
  details: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  amount: {
    fontSize: 14,
    fontWeight: "700",
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  description: {
    fontSize: 14,
    color: "#7228dc",
    marginBottom: 4,
  },
  meta: {
    fontSize: 12,
    color: "#833be8c5",
    flexShrink: 1,
  },
  recurringFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  expenseInfosContainer: {
    flexDirection: "column",
    gap: 3,
  },
});
