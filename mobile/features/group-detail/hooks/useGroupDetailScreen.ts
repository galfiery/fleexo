import { ExpenseGroupDetail } from "@/features/expenses/dto/expenses.dto";
import { useGroupExpenses } from "@/features/groups/hooks/useGroupExpenses";
import { useGroupOverview } from "@/features/groups/hooks/useGroupOverview";
import { useGroups } from "@/features/groups/hooks/useGroups";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";

export function useGroupDetailScreen() {
  const router = useRouter();
  const { selectedGroup, loading: loadingGroups } = useGroups();
  const { expenses, selectExpense, reload } = useGroupExpenses();
  const groupId = selectedGroup?.id ?? "";
  const {
    overview,
    loading: loadingOverview,
    reload: reloadOverview,
  } = useGroupOverview(groupId);
  const [showBalances, setShowBalances] = useState(false);

  const hasGroup = !!selectedGroup;

  useFocusEffect(
    useCallback(() => {
      if (!selectedGroup) {
        router.replace("/groups");
        return;
      }
      reloadOverview();
    }, [selectedGroup, router, reloadOverview]),
  );

  const toggleBalances = useCallback(() => {
    setShowBalances((prev) => !prev);
  }, []);

  const handleSelectExpense = useCallback(
    (expense: ExpenseGroupDetail) => {
      selectExpense(expense);
    },
    [selectExpense],
  );

  return {
    selectedGroup,
    expenses,
    overview,
    showBalances,
    hasGroup,
    isLoading: loadingGroups || loadingOverview,
    toggleBalances,
    reload,
    reloadOverview,
    handleSelectExpense,
  };
}
