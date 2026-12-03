import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { calculateBalance } from "@/features/expenses/utils/expenses-utils";
import { GroupDetailSkeleton } from "@/features/group-detail/components/GroupDetailSkeleton";
import { t } from "i18next";
import { Receipt, Wallet } from "lucide-react-native";
import React from "react";
import { useGroupDetailActions } from "../hooks/useGroupDetailActions";
import { useGroupDetailScreen } from "../hooks/useGroupDetailScreen";
import { GroupDetailView } from "../views/GroupDetailView";

export default function GroupDetailScreen() {
  const screen = useGroupDetailScreen();
  const actions = useGroupDetailActions({
    selectedGroup: screen.selectedGroup,
    reload: screen.reload,
    reloadOverview: screen.reloadOverview,
    selectExpense: screen.handleSelectExpense,
  });
  const loggedUser = useAuthStore((state) => state.user);

  if (screen.isLoading) return <GroupDetailSkeleton />;
  if (!screen.hasGroup || !screen.selectedGroup) return null;

  return (
    <GroupDetailView
      selectedGroup={screen.selectedGroup}
      expenses={screen.expenses || []}
      overview={screen.overview}
      showBalances={screen.showBalances}
      toggleBalances={screen.toggleBalances}
      summaryItems={
        screen.overview
          ? [
              {
                label: t("cards.summaryCard.totalExpenses"),
                value: calculateBalance(screen.overview.totalExpenses, 1),
                positive: false,
                icon: <Receipt size={16} color="#ef4444" />,
              },
              {
                label: t("cards.summaryCard.totalExpended"),
                value: calculateBalance(screen.overview.totalExpended, 1),
                positive: false,
                icon: <Wallet size={16} color="#ef4444" />,
              },
            ]
          : []
      }
      loggedUser={loggedUser}
      onSettingsPress={actions.handleEditGroup}
      onExpensePress={actions.handleExpensePress}
      onAddExpense={actions.handleAddExpense}
      onLeaveGroup={actions.handleLeaveGroup}
      leaveGroupLoading={actions.leaveGroupLoading}
    />
  );
}
