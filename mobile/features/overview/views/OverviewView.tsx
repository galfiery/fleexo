import ScreenBackground from "@/components/ui/ScreenBackground";
import { UserDetail } from "@/features/auth/dto/user.dto";
import { BudgetCard } from "@/features/budgets/components/BudgetCard";
import { BudgetCardSkeleton } from "@/features/budgets/components/BudgetCardSkeleton";
import { BudgetBase } from "@/features/budgets/dto/budget.dto";
import { ExpensesList } from "@/features/expenses/components/ExpensesList";
import { ExpenseBase } from "@/features/expenses/dto/expenses.dto";
import { GroupBase } from "@/features/groups/dto/group.dto";
import Header from "@/features/layout/components/Header";
import { useTheme } from "@/features/theme/useTheme";
import { Translate } from "@/types/i18n";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyStateCard } from "../components/EmptyStateCard";
import {
  RecentExpensesSkeleton,
  RecentGroupExpensesSkeleton,
  RecentGroupsSkeleton,
} from "../components/OverviewSkeleton";
import {
  GroupExpenseItem,
  RecentGroupExpensesCard,
} from "../components/RecentGroupExpensesCard";
import { RecentGroupsSlider } from "../components/RecentGroupsSlider";
import { SectionHeader } from "../components/SectionHeader";
import { SelectedWalletBar } from "@/features/wallets/components/SelectedWalletBar";

type Props = {
  t: Translate;
  loggedUser: UserDetail | null;
  greeting: string;
  recentGroups: GroupBase[];
  loadingGroups: boolean;
  recentGroupExpenses: GroupExpenseItem[];
  loadingGroupExpenses: boolean;
  recentExpensesGrouped: Record<string, ExpenseBase[]>;
  hasRecentExpenses: boolean;
  loadingExpenses: boolean;
  thisMonthBudgets: BudgetBase[];
  loadingBudgets: boolean;
  onSelectGroup: (group: GroupBase) => void;
  onSeeAllGroups: () => void;
  onSeeAllExpenses: () => void;
  onAddGroup: () => void;
  onGroupExpensePress: (item: GroupExpenseItem) => void;
  onExpensePress: (expense: ExpenseBase) => void;
  onBudgetPress: (budget: BudgetBase) => void;
  onSeeAllBudgets: () => void;
  onManageWallets: () => void;
};

export function OverviewView({
  t,
  loggedUser,
  greeting,
  recentGroups,
  loadingGroups,
  recentGroupExpenses,
  loadingGroupExpenses,
  recentExpensesGrouped,
  hasRecentExpenses,
  loadingExpenses,
  thisMonthBudgets,
  loadingBudgets,
  onSelectGroup,
  onSeeAllGroups,
  onSeeAllExpenses,
  onAddGroup,
  onGroupExpensePress,
  onExpensePress,
  onBudgetPress,
  onSeeAllBudgets,
  onManageWallets,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: colors.containerBg }]}>
      <ScreenBackground />

      <Header title={t("pages.overview.title")} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 100 },
        ]}
      >
        {loggedUser && (
          <Text style={[styles.greeting, { color: colors.textPrimary }]}>
            {greeting}
          </Text>
        )}

        <View style={styles.sectionContainer}>
          <SectionHeader title={t("pages.overview.selectedWallet")} />
          <SelectedWalletBar onManageWallets={onManageWallets} />
        </View>

        <View style={styles.sectionContainer}>
          <SectionHeader
            title={t("pages.overview.recentGroups")}
            seeAllLabel={t("pages.overview.seeAll")}
            onSeeAll={recentGroups.length > 0 ? onSeeAllGroups : undefined}
          />
          {loadingGroups ? (
            <RecentGroupsSkeleton />
          ) : (
            <RecentGroupsSlider
              t={t}
              groups={recentGroups}
              onSelectGroup={onSelectGroup}
              onAddGroup={onAddGroup}
            />
          )}

          <View style={styles.subSection}>
            <Text
              style={[styles.subSectionTitle, { color: colors.textSecondary }]}
            >
              {t("pages.overview.recentGroupExpenses")}
            </Text>
            {loadingGroupExpenses ? (
              <RecentGroupExpensesSkeleton />
            ) : recentGroupExpenses.length > 0 ? (
              <RecentGroupExpensesCard
                items={recentGroupExpenses}
                currency={loggedUser?.currency?.symbol ?? "€"}
                onExpensePress={onGroupExpensePress}
              />
            ) : (
              <EmptyStateCard
                illustration={require("../../../assets/illustrations/ill-expense-group-1.png")}
                title={t("pages.expensesGroup.emptyState.title")}
                subtitle={t("pages.expensesGroup.emptyState.subtitle")}
              />
            )}
          </View>
        </View>

        <View style={styles.sectionContainer}>
          <SectionHeader
            title={t("pages.overview.thisMonthBudgets")}
            seeAllLabel={t("pages.overview.seeAll")}
            onSeeAll={thisMonthBudgets.length > 0 ? onSeeAllBudgets : undefined}
          />
          {loadingBudgets ? (
            <>
              <BudgetCardSkeleton />
              <BudgetCardSkeleton />
            </>
          ) : thisMonthBudgets.length > 0 ? (
            <View>
              {thisMonthBudgets.map((budget) => (
                <BudgetCard
                  key={budget.id}
                  budget={budget}
                  currency={loggedUser?.currency?.symbol}
                  onPress={onBudgetPress}
                />
              ))}
            </View>
          ) : (
            <EmptyStateCard
              illustration={require("../../../assets/illustrations/ill-chart-1.png")}
              title={t("pages.budgets.emptyState.title")}
              subtitle={t("pages.budgets.emptyState.subtitle")}
            />
          )}
        </View>

        <View style={[styles.sectionContainer, styles.tightTop]}>
          <SectionHeader
            title={t("pages.overview.recentExpenses")}
            seeAllLabel={t("pages.overview.seeAll")}
            onSeeAll={hasRecentExpenses ? onSeeAllExpenses : undefined}
          />
          {loadingExpenses ? (
            <RecentExpensesSkeleton />
          ) : hasRecentExpenses ? (
            <ExpensesList
              groupedExpenses={recentExpensesGrouped}
              t={t}
              currency={loggedUser?.currency?.symbol}
              onExpensePress={onExpensePress}
            />
          ) : (
            <EmptyStateCard
              illustration={require("../../../assets/illustrations/ill-hand-1.png")}
              title={t("pages.expenses.emptyState.title")}
              subtitle={t("pages.expenses.emptyState.subtitle")}
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  greeting: {
    fontSize: 20,
    fontWeight: "700",
    marginHorizontal: 20,
    marginTop: 4,
    marginBottom: 4,
  },
  sectionContainer: {
    flexDirection: "column",
    gap: 12,
    marginHorizontal: 20,
    marginVertical: 10,
  },
  tightTop: {
    marginTop: 0,
  },
  subSection: {
    flexDirection: "column",
    gap: 8,
    marginTop: 4,
  },
  subSectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
});
