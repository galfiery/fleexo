import { CreateExpenseGroupRequestDto } from "@/features/expenses/dto/create-expense-group.dto";
import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import GroupsService from "../../groups/services/groups.service";

export function useCreateExpenseGroup() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: ({
      groupId,
      dto,
    }: {
      groupId: string;
      dto: CreateExpenseGroupRequestDto;
    }) => GroupsService.createExpenseGroup(groupId, dto),
    invalidateKeys: ({ groupId }) => staleAfter.groupExpense(groupId),
  });

  const createExpenseGroup = async (
    groupId: string,
    dto: CreateExpenseGroupRequestDto,
  ) => {
    return await mutateAsync({ groupId, dto });
  };

  return {
    createExpenseGroup,
    loading,
  };
}
