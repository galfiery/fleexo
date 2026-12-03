import { useAppModal } from "@/components/modals/context/AppModalContext";
import Button from "@/components/ui/Button";
import { RecurringPulseDot } from "@/components/ui/RecurringPulseDot";
import { RecurringStatusBadge } from "@/components/ui/RecurringStatusBadge";
import { useTheme } from "@/features/theme/useTheme";
import dayjs from "dayjs";
import "dayjs/locale/de";
import "dayjs/locale/en";
import "dayjs/locale/es";
import "dayjs/locale/fr";
import "dayjs/locale/it";
import { ChevronRight } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Translate } from "@/types/i18n";
import { ExpenseBase } from "../dto/expenses.dto";
import { getCategoryLabel } from "../utils/category-label";
import { calculateBalance, formatAmount } from "../utils/expenses-utils";

const PREVIEW_LIMIT = 5;

export type ExpensesListProps = {
  groupedExpenses: Record<string, ExpenseBase[]>;
  t: Translate;
  currency?: string;
  onExpensePress: (e: ExpenseBase) => void;
};

function countExpenses(grouped: Record<string, ExpenseBase[]>): number {
  return Object.values(grouped).reduce((sum, exps) => sum + exps.length, 0);
}

function sliceGroupedExpenses(
  grouped: Record<string, ExpenseBase[]>,
  limit: number,
): Record<string, ExpenseBase[]> {
  const result: Record<string, ExpenseBase[]> = {};
  let remaining = limit;
  for (const [key, exps] of Object.entries(grouped)) {
    if (remaining <= 0) break;
    const slice = exps.slice(0, remaining);
    if (slice.length > 0) result[key] = slice;
    remaining -= slice.length;
  }
  return result;
}

function dailyNet(exps: ExpenseBase[]): number {
  return exps.reduce((sum, e) => sum + (e.isIncome ? e.amount : -e.amount), 0);
}

type ExpenseRowProps = {
  expense: ExpenseBase;
  t: Translate;
  currency?: string;
  isLast: boolean;
  onPress: (e: ExpenseBase) => void;
};

function ExpenseRow({
  expense,
  t,
  currency,
  isLast,
  onPress,
}: ExpenseRowProps) {
  const { colors } = useTheme();
  const isIncome = !!expense.isIncome;
  const categoryLabel = getCategoryLabel(expense.category, t);

  return (
    <TouchableOpacity
      style={[
        styles.row,
        !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border },
      ]}
      onPress={() => onPress(expense)}
      activeOpacity={0.6}
    >
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: expense.category?.color },
        ]}
      >
        <Text style={styles.icon}>{expense.category?.icon}</Text>
      </View>

      <View style={styles.details}>
        <Text
          style={[styles.description, { color: colors.expenseDescriptionText }]}
          numberOfLines={1}
        >
          {expense.description}
        </Text>
        {/* Card footer: category label, plus the recurring indicator when
            this expense belongs to a series (active = pulsing color,
            paused = static gray — see RecurringPulseDot). */}
        <View style={styles.footerRow}>
          <Text
            style={[styles.meta, { color: colors.expenseMetaText }]}
            numberOfLines={1}
          >
            {categoryLabel}
          </Text>
          {!!expense.recurringStatus && (
            <RecurringPulseDot
              variant={isIncome ? "income" : "expense"}
              active={expense.recurringStatus === "active"}
            />
          )}
        </View>
      </View>

      <View style={styles.amountColumn}>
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
          {isIncome ? "+" : "-"}
          {currency ?? "€"} {calculateBalance(expense.amount, 1)}
        </Text>
        {!!expense.recurringStatus && (
          <RecurringStatusBadge
            active={expense.recurringStatus === "active"}
            style={styles.statusBadge}
          />
        )}
      </View>

      <ChevronRight size={16} color={colors.textMuted} style={styles.chevron} />
    </TouchableOpacity>
  );
}

function GroupList({
  groupedExpenses,
  t,
  currency,
  onExpensePress,
}: ExpensesListProps) {
  const { colors } = useTheme();
  const { i18n } = useTranslation();
  const lang = i18n.language || "en";
  const entries = Object.entries(groupedExpenses);

  if (entries.length === 0) {
    return (
      <View
        style={[
          styles.card,
          styles.emptyCard,
          { backgroundColor: colors.glassBg, borderColor: colors.borderCard },
        ]}
      >
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          {t("pages.expenses.noResults")}
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.glassBg, borderColor: colors.borderCard },
      ]}
    >
      {entries.map(([key, exps], sectionIndex) => {
        const date = dayjs(key).locale(lang);
        const net = dailyNet(exps);
        const isPositive = net >= 0;

        const today = dayjs().startOf("day");
        const yesterday = today.subtract(1, "day");
        let dayLabel: string;
        if (date.isSame(today, "day")) {
          dayLabel = t("days.today");
        } else if (date.isSame(yesterday, "day")) {
          dayLabel = t("days.yesterday");
        } else {
          dayLabel = date.format("ddd, D MMM YYYY");
        }

        return (
          <View key={key}>
            <View
              style={[
                styles.sectionHeader,
                {
                  backgroundColor: colors.selectSearchBg,
                  borderBottomColor: colors.border,
                },
                sectionIndex > 0 && {
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.dayLabel, { color: colors.monthText }]}>
                {dayLabel}
              </Text>
              <Text
                style={[
                  styles.dailyTotal,
                  {
                    color: isPositive
                      ? colors.incomeAmountText
                      : colors.expenseAmountText,
                  },
                ]}
              >
                {isPositive ? "+" : "-"}
                {currency ?? "€"} {formatAmount(Math.abs(net))}
              </Text>
            </View>

            {exps.map((exp, i) => (
              <ExpenseRow
                key={exp.id}
                expense={exp}
                t={t}
                currency={currency}
                isLast={i === exps.length - 1}
                onPress={onExpensePress}
              />
            ))}
          </View>
        );
      })}
    </View>
  );
}

function AllExpensesModalContent({
  groupedExpenses,
  t,
  currency,
  onExpensePress,
}: ExpensesListProps) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingBottom: insets.bottom + 16,
      }}
    >
      <GroupList
        groupedExpenses={groupedExpenses}
        t={t}
        currency={currency}
        onExpensePress={onExpensePress}
      />
    </ScrollView>
  );
}

export const ExpensesList = ({
  groupedExpenses,
  t,
  currency,
  onExpensePress,
}: ExpensesListProps) => {
  const { open } = useAppModal();
  const insets = useSafeAreaInsets();
  const totalCount = countExpenses(groupedExpenses);
  const hasMore = totalCount > PREVIEW_LIMIT;
  const visibleExpenses = hasMore
    ? sliceGroupedExpenses(groupedExpenses, PREVIEW_LIMIT)
    : groupedExpenses;

  const handleShowAll = () => {
    open(
      <AllExpensesModalContent
        groupedExpenses={groupedExpenses}
        t={t}
        currency={currency}
        onExpensePress={onExpensePress}
      />,
      { title: t("pages.expenses.showAll") },
    );
  };

  return (
    <View style={{ paddingBottom: insets.bottom + 50 }}>
      <GroupList
        groupedExpenses={visibleExpenses}
        t={t}
        currency={currency}
        onExpensePress={onExpensePress}
      />
      {hasMore && (
        <Button
          variant="outline"
          text={t("pages.expenses.showAll")}
          fullWidth
          onPress={handleShowAll}
          style={{ marginTop: 14 }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  emptyCard: {
    paddingVertical: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 14,
    fontWeight: "500",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  dayLabel: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  dailyTotal: {
    fontSize: 13,
    fontWeight: "700",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    fontSize: 18,
  },
  details: {
    flex: 1,
    gap: 2,
  },
  description: {
    fontSize: 14,
    fontWeight: "600",
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  meta: {
    fontSize: 12,
    flexShrink: 1,
  },
  amountColumn: {
    alignItems: "flex-end",
    gap: 4,
  },
  amount: {
    fontSize: 14,
    fontWeight: "700",
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  chevron: {
    marginLeft: 2,
  },
});
