import { queryKeys } from "@/services/queryKeys";
import { useQuery } from "@tanstack/react-query";
import GroupsService from "../services/groups.service";
import { useGroupExpensesStore } from "./useGroupExpensesStore";
import { useGroupsStore } from "./useGroupsStore";

export function useGroupExpenses() {
  const selectedGroup = useGroupsStore((state) => state.selectedGroup);

  const { selectedExpense, selectExpense, clearSelectedExpense } =
    useGroupExpensesStore();

  const groupId = selectedGroup?.id;

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.groupExpenses(groupId),
    queryFn: () => GroupsService.getGroupExpenses(groupId!),
    enabled: !!groupId,
  });

  return {
    expenses: data ?? [],
    loading: isLoading,
    error,
    reload: refetch,
    selectedExpense,
    selectExpense,
    clearSelectedExpense,
  };
}
