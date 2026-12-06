import type { UpdateGroupExpenseRequest } from "@fleexo/shared";
import { useGroupsStore } from "@/features/groups/hooks/useGroupsStore";
import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import GroupsService from "../../groups/services/groups.service";

export function useUpdateExpenseGroup() {
  const selectedGroupId = useGroupsStore((state) => state.selectedGroup?.id);

  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: ({
      expenseId,
      dto,
    }: {
      expenseId: string;
      dto: UpdateGroupExpenseRequest;
    }) => GroupsService.updateExpenseGroup(expenseId, dto),
    invalidateKeys: staleAfter.groupExpense(selectedGroupId),
  });

  const updateExpenseGroup = async (
    expenseId: string,
    dto: UpdateGroupExpenseRequest,
  ) => {
    return await mutateAsync({ expenseId, dto });
  };

  return {
    updateExpenseGroup,
    loading,
  };
}
