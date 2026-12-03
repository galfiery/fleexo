import React from "react";
import { useOverviewScreen } from "../hooks/useOverviewScreen";
import { OverviewView } from "../views/OverviewView";

export default function OverviewScreen() {
  const screen = useOverviewScreen();

  return (
    <OverviewView
      t={screen.t}
      loggedUser={screen.loggedUser}
      greeting={screen.greeting}
      recentGroups={screen.recentGroups}
      loadingGroups={screen.loadingGroups}
      recentGroupExpenses={screen.recentGroupExpenses}
      loadingGroupExpenses={screen.loadingGroupExpenses}
      recentExpensesGrouped={screen.recentExpensesGrouped}
      hasRecentExpenses={screen.hasRecentExpenses}
      loadingExpenses={screen.loadingExpenses}
      thisMonthBudgets={screen.thisMonthBudgets}
      loadingBudgets={screen.loadingBudgets}
      onSelectGroup={screen.handleSelectGroup}
      onSeeAllGroups={screen.handleSeeAllGroups}
      onSeeAllExpenses={screen.handleSeeAllExpenses}
      onAddGroup={screen.handleAddGroup}
      onGroupExpensePress={screen.handleGroupExpensePress}
      onExpensePress={screen.handleExpensePress}
      onBudgetPress={screen.handleBudgetPress}
      onSeeAllBudgets={screen.handleSeeAllBudgets}
      onManageWallets={screen.handleManageWallets}
    />
  );
}
