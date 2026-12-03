import { ExpenseGroupDetail } from "@/features/expenses/dto/expenses.dto";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { StyleSheet, View } from "react-native";
import { GroupExpenseRow } from "./GroupExpenseRow";

export type GroupExpenseItem = {
  expense: ExpenseGroupDetail;
  groupId: string;
  groupName: string;
};

type Props = {
  items: GroupExpenseItem[];
  currency: string;
  onExpensePress?: (item: GroupExpenseItem) => void;
};

export function RecentGroupExpensesCard({
  items,
  currency,
  onExpensePress,
}: Props) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.glassBg, borderColor: colors.borderCard },
      ]}
    >
      {items.map((item, index) => (
        <GroupExpenseRow
          key={item.expense.id}
          expense={item.expense}
          groupName={item.groupName}
          currency={currency}
          isLast={index === items.length - 1}
          onPress={onExpensePress ? () => onExpensePress(item) : undefined}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
});
