import ScreenBackground from "@/components/ui/ScreenBackground";
import EmptyState from "@/components/ui/EmptyState";
import { UserDetail } from "@/features/auth/dto/user.dto";
import { BudgetBase } from "@/features/budgets/dto/budget.dto";
import { ExpensesList } from "@/features/expenses/components/ExpensesList";
import { ExpenseBase } from "@/features/expenses/dto/expenses.dto";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BudgetDetailHeader from "../components/BudgetsDetailViewHeader";

type Props = {
  budget: BudgetBase;
  groupedExpenses: Record<string, ExpenseBase[]>;
  loggedUser: UserDetail | null;
  onEditPress?: () => void;
  onExpensePress: (expense: ExpenseBase) => void;
};

export const BudgetDetailView = ({
  budget,
  groupedExpenses,
  loggedUser,
  onEditPress,
  onExpensePress,
}: Props) => {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const hasExpenses = Object.values(groupedExpenses).some((g) => g.length > 0);

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top, backgroundColor: colors.containerBg },
      ]}
    >
      <ScreenBackground />

      <BudgetDetailHeader
        title={budget.title}
        categoryIcon={budget.category?.icon}
        categoryColor={budget.category?.color}
        onEditPress={onEditPress}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {hasExpenses ? (
          <ExpensesList
            groupedExpenses={groupedExpenses}
            t={t}
            currency={loggedUser?.currency?.symbol}
            onExpensePress={onExpensePress}
          />
        ) : (
          <EmptyState
            title={t("pages.expenses.emptyState.title")}
            description={t("pages.expenses.emptyState.subtitle")}
            illustration={require("../../../assets/illustrations/ill-hand-1.png")}
          />
        )}

        <View style={{ height: 16 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: {
    flex: 1,
    paddingHorizontal: 24,
  },
  scrollContent: {
    paddingBottom: 80,
    gap: 16,
  },
});
