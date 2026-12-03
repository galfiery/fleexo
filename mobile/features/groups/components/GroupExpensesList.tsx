import Avatar from "@/components/ui/Avatar";
import {
  getDisplayName,
  getInitials,
} from "@/features/auth/utils/user-display";
import ExpenseCard from "@/features/expenses/components/ExpenseCard";
import { ExpenseGroupDetail } from "@/features/expenses/dto/expenses.dto";
import { getResolvedLocale } from "@/features/expenses/utils/expenses-utils";
import { useTheme } from "@/features/theme/useTheme";
import { Translate } from "@/types/i18n";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { GroupBase } from "../dto/group.dto";

interface GroupExpensesListProps {
  group: GroupBase;
  expenses: ExpenseGroupDetail[];
  onExpensePress: (expense: ExpenseGroupDetail) => void;
}

const GroupExpensesList = ({
  group,
  expenses,
  onExpensePress,
}: GroupExpensesListProps) => {
  const { t } = useTranslation();
  const [groupedByMonth, setGroupedByMonth] = React.useState<
    Record<string, ExpenseGroupDetail[]>
  >({});
  const [locale, setLocale] = React.useState<string>("en-EN");

  React.useEffect(() => {
    const loadGroupedExpenses = async () => {
      const resolvedLocale = await getResolvedLocale();
      setLocale(resolvedLocale);

      const grouped = expenses.reduce(
        (acc, expense) => {
          const monthYear = new Date(expense.date).toLocaleDateString(
            resolvedLocale,
            { month: "long", year: "numeric" },
          );
          if (!acc[monthYear]) acc[monthYear] = [];
          acc[monthYear].push(expense);
          return acc;
        },
        {} as Record<string, ExpenseGroupDetail[]>,
      );

      setGroupedByMonth(grouped);
    };

    loadGroupedExpenses();
  }, [expenses]);

  return (
    <>
      {Object.entries(groupedByMonth).map(([monthYear, monthExpenses]) => (
        <MonthGroup
          group={group}
          key={monthYear}
          monthYear={monthYear}
          expenses={monthExpenses}
          onExpensePress={onExpensePress}
          t={t}
          locale={locale}
        />
      ))}
    </>
  );
};

const MonthGroup = ({
  group,
  monthYear,
  expenses,
  onExpensePress,
  t,
  locale,
}: {
  group: GroupBase;
  monthYear: string;
  expenses: ExpenseGroupDetail[];
  onExpensePress: (expense: ExpenseGroupDetail) => void;
  t: Translate;
  locale: string;
}) => {
  const { colors } = useTheme();
  const groupedByDay = expenses.reduce(
    (acc, expense) => {
      const date = new Date(expense.date).toLocaleDateString(locale, {
        day: "2-digit",
        month: "long",
      });
      if (!acc[date]) acc[date] = [];
      acc[date].push(expense);
      return acc;
    },
    {} as Record<string, ExpenseGroupDetail[]>,
  );

  return (
    <View>
      <View style={styles.monthHeader}>
        <View
          style={[styles.monthPill, { backgroundColor: colors.selectSearchBg }]}
        >
          <Text style={[styles.monthText, { color: colors.primary }]}>
            {monthYear}
          </Text>
        </View>
      </View>
      {Object.entries(groupedByDay).map(([date, expensesList]) => (
        <DayGroup
          group={group}
          key={date}
          date={date}
          expenses={expensesList}
          onExpensePress={onExpensePress}
          t={t}
        />
      ))}
    </View>
  );
};

const DayGroup = ({
  group,
  date,
  expenses,
  onExpensePress,
  t,
}: {
  group: GroupBase;
  date: string;
  expenses: ExpenseGroupDetail[];
  onExpensePress: (expense: ExpenseGroupDetail) => void;
  t: Translate;
}) => {
  const { colors } = useTheme();
  return (
    <View style={styles.dateGroup}>
      <Text style={[styles.dateLabel, { color: colors.textPrimary }]}>
        {date}
      </Text>
      {expenses.map((expense) => (
        <View key={expense.id} style={styles.expenseWrapper}>
          <View style={styles.expenseRow}>
            <View style={{ flex: 1 }}>
              <ExpenseCard
                currency={group?.currency?.symbol || "€"}
                expense={expense}
                onPress={() => onExpensePress(expense)}
              />
            </View>
          </View>
          {expense.owner && (
            <View style={styles.expenseMeta}>
              <Avatar
                label={getInitials(expense.owner)}
                size={18}
                fontSize={8}
                style={styles.ownerAvatar}
              />
              <Text
                style={[
                  styles.expenseMetaText,
                  { color: colors.textSecondary },
                ]}
              >
                {t("common.paidBy")}{" "}
                <Text
                  style={[
                    styles.expenseMetaHighlight,
                    { color: colors.textPrimary },
                  ]}
                >
                  {getDisplayName(expense.owner, t)}
                </Text>
              </Text>
            </View>
          )}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  monthHeader: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 4,
  },
  monthPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  monthText: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.3,
    textTransform: "capitalize",
  },
  dateGroup: {
    marginBottom: 16,
  },
  dateLabel: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 12,
    textTransform: "capitalize",
  },
  expenseWrapper: {
    display: "flex",
    flexDirection: "column",
    marginBottom: 12,
  },
  expenseRow: {
    flexDirection: "row",
    width: "100%",
    alignItems: "center",
  },
  expenseMeta: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 6,
    gap: 8,
  },
  ownerAvatar: {
    borderWidth: 1,
  },
  expenseMetaText: {
    fontSize: 12,
    flex: 1,
  },
  expenseMetaHighlight: {
    fontWeight: "700",
  },
});

export default GroupExpensesList;
