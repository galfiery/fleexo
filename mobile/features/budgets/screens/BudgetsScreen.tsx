import ScreenBackground from "@/components/ui/ScreenBackground";
import EmptyState from "@/components/ui/EmptyState";
import { FilterChips } from "@/components/ui/FilterChips";
import SegmentedTabs from "@/components/ui/SegmentedTabs";
import { useAppModal } from "@/components/modals/context/AppModalContext";
import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { ExpensesFab } from "@/features/expenses/components/ExpensesFab";
import { ManageRecurringModal } from "@/features/expenses/components/ManageRecurringModal";
import { useExpenseModal } from "@/features/expenses/hooks/useExpenseModal";
import { useExpensesScreen } from "@/features/expenses/hooks/useExpensesScreen";
import { ExpensesOverview } from "@/features/expenses-overview/components/ExpensesOverview";
import { ExpensesOverviewSkeleton } from "@/features/expenses-overview/components/ExpensesOverviewSkeleton";
import Header from "@/features/layout/components/Header";
import { useTheme } from "@/features/theme/useTheme";
import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BudgetCard } from "../components/BudgetCard";
import { BudgetCardSkeleton } from "../components/BudgetCardSkeleton";
import { BudgetsFab } from "../components/BudgetsFab";
import { ManageBudgetsModal } from "../components/ManageBudgetsModal";
import { MonthSelector } from "../components/MonthSelector";
import { FrequencyFilter } from "../hooks/useBudgetsView";
import { useBudgetsScreen } from "../hooks/useBudgetsScreen";

type Section = "expenses" | "budgets";
type BudgetTypeTab = "standard" | "long";

export const BudgetsScreen = () => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [activeSection, setActiveSection] = useState<Section>("expenses");
  const [budgetTypeTab, setBudgetTypeTab] = useState<BudgetTypeTab>("standard");

  const loggedUser = useAuthStore((state) => state.user);
  const { open: openModal } = useAppModal();

  const expensesScreen = useExpensesScreen();
  const { openCreateExpense, openCreateIncome, openExpense } =
    useExpenseModal();

  const { t, loading, budgetsView, handleBudgetPress } = useBudgetsScreen();

  const {
    selectedMonth,
    selectedYear,
    frequencyFilter,
    setFrequencyFilter,
    handlePrevMonth,
    handleNextMonth,
    standardBudgets,
    longBudgets,
    hasWeekly,
    hasMonthly,
  } = budgetsView;

  const currency = loggedUser?.currency?.symbol ?? "€";
  const isExpenses = activeSection === "expenses";
  const isStandard = budgetTypeTab === "standard";

  const frequencyFilters = [
    {
      id: "all",
      label: t("pages.budgets.filters.all"),
      value: null as FrequencyFilter,
    },
    ...(hasWeekly
      ? [
          {
            id: "weekly",
            label: t("pages.budgets.filters.weekly"),
            value: "weekly" as FrequencyFilter,
          },
        ]
      : []),
    ...(hasMonthly
      ? [
          {
            id: "monthly",
            label: t("pages.budgets.filters.monthly"),
            value: "monthly" as FrequencyFilter,
          },
        ]
      : []),
  ];

  const visibleBudgets = isStandard
    ? frequencyFilter
      ? standardBudgets.filter((b) => b.frequency === frequencyFilter)
      : standardBudgets
    : longBudgets;

  // The modal itself is free to open — viewing an existing recurring
  // series isn't Premium-gated. Every action inside it (edit/pause/resume/
  // delete) is what's actually gated, via requirePremium() in
  // ManageRecurringModal itself.
  const handleOpenManageRecurring = () => {
    openModal(<ManageRecurringModal />, {
      title: t("forms.recurringManagement.title"),
    });
  };

  // Budgets aren't a Premium feature today (creating one already isn't
  // gated — see BudgetsController), so managing them isn't either.
  const handleOpenManageBudgets = () => {
    openModal(<ManageBudgetsModal />, {
      title: t("forms.budgetManagement.title"),
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.containerBg }]}>
      <ScreenBackground />

      <Header
        title={isExpenses ? t("pages.expenses.title") : t("common.budget")}
        onSettingsPress={
          isExpenses ? handleOpenManageRecurring : handleOpenManageBudgets
        }
      />

      <SegmentedTabs
        style={styles.sectionSwitcher}
        tabs={[
          { value: "expenses", label: t("common.expenses") },
          { value: "budgets", label: t("common.budget") },
        ]}
        value={activeSection}
        onChange={setActiveSection}
      />

      {isExpenses ? (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.expensesScrollContent,
              { paddingBottom: insets.bottom + 100 },
            ]}
          >
            <View style={[styles.sectionContainer, styles.overviewContainer]}>
              {expensesScreen.loadingOverview ? (
                <ExpensesOverviewSkeleton />
              ) : (
                <ExpensesOverview
                  t={expensesScreen.t}
                  overview={expensesScreen.overview}
                  summaryOverview={expensesScreen.summaryOverview}
                  format={expensesScreen.format}
                  steps={expensesScreen.steps}
                  setFormat={expensesScreen.setFormat}
                  setSteps={expensesScreen.setSteps}
                  isAllPeriods={expensesScreen.isAllPeriods}
                  setAllPeriods={expensesScreen.setAllPeriods}
                  periodOptions={expensesScreen.periodOptions}
                  searchQuery={expensesScreen.searchQuery}
                  setSearchQuery={expensesScreen.setSearchQuery}
                  loggedUser={loggedUser}
                  onBarClick={expensesScreen.handleBarClick}
                  selectedBarIndex={expensesScreen.selectedBarIndex}
                  onExpensePress={openExpense}
                  groupedExpenses={expensesScreen.groupedExpenses}
                  hasNoExpenses={expensesScreen.hasNoExpenses || false}
                />
              )}
            </View>
          </ScrollView>

          <ExpensesFab
            onAddIncome={openCreateIncome}
            onAddExpense={openCreateExpense}
          />
        </>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.sectionContainer}>
              <MonthSelector
                month={selectedMonth}
                year={selectedYear}
                onPrev={handlePrevMonth}
                onNext={handleNextMonth}
              />
            </View>

            <SegmentedTabs
              style={styles.sectionSwitcher}
              tabs={[
                { value: "standard", label: t("forms.budget.typeStandard") },
                { value: "long", label: t("forms.budget.typeLong") },
              ]}
              value={budgetTypeTab}
              onChange={setBudgetTypeTab}
            />

            {isStandard && (hasWeekly || hasMonthly) && (
              <View style={styles.frequencyContainer}>
                <FilterChips
                  filters={frequencyFilters}
                  activeFilter={frequencyFilter}
                  onFilterChange={setFrequencyFilter}
                />
              </View>
            )}

            <View style={styles.sectionContainer}>
              {loading ? (
                <>
                  <BudgetCardSkeleton />
                  <BudgetCardSkeleton />
                  <BudgetCardSkeleton />
                </>
              ) : visibleBudgets.length === 0 ? (
                <EmptyState
                  title={t("pages.budgets.emptyState.title")}
                  description={t("pages.budgets.emptyState.subtitle")}
                  illustration={require("../../../assets/illustrations/ill-hand-1.png")}
                />
              ) : (
                visibleBudgets.map((budget) => (
                  <BudgetCard
                    key={budget.id}
                    budget={budget}
                    currency={currency}
                    onPress={handleBudgetPress}
                  />
                ))
              )}
            </View>
          </ScrollView>

          <BudgetsFab />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: 120 },
  expensesScrollContent: { flexGrow: 1 },
  sectionContainer: { marginHorizontal: 20, marginVertical: 10 },
  overviewContainer: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
  },
  frequencyContainer: { marginHorizontal: 20, marginVertical: 10 },
  sectionSwitcher: { marginHorizontal: 20, marginBottom: 8 },
});
