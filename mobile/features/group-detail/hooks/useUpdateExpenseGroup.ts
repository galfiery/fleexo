import { UpdateExpenseGroupRequestDto } from "@/features/expenses/dto/update-expense-group.dto";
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
      dto: UpdateExpenseGroupRequestDto;
    }) => GroupsService.updateExpenseGroup(expenseId, dto),
    invalidateKeys: staleAfter.groupExpense(selectedGroupId),
  });

  const updateExpenseGroup = async (
    expenseId: string,
    dto: UpdateExpenseGroupRequestDto,
  ) => {
    return await mutateAsync({ expenseId, dto });
  };

  return {
    updateExpenseGroup,
    loading,
  };
}
