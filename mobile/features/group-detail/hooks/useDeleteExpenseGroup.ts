import { useGroupsStore } from "@/features/groups/hooks/useGroupsStore";
import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import GroupsService from "../../groups/services/groups.service";

export function useDeleteExpenseGroup() {
  const selectedGroupId = useGroupsStore((state) => state.selectedGroup?.id);

  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (expenseId: string) => {
      if (!selectedGroupId) throw new Error("No group selected");
      return GroupsService.deleteExpenseGroup(selectedGroupId, expenseId);
    },
    invalidateKeys: staleAfter.groupExpense(selectedGroupId),
  });

  return {
    deleteExpenseGroup: mutateAsync,
    loading,
  };
}
