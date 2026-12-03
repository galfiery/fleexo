import { handleAppError } from "@/errors/hooks/useAppError";
import { queryKeys } from "@/services/queryKeys";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UpdateGroupRequestDto } from "../../groups/dto/create-group.dto";
import { GroupBase } from "../../groups/dto/group.dto";
import { useGroupsStore } from "../../groups/hooks/useGroupsStore";
import GroupsService from "../../groups/services/groups.service";

export function useUpdateGroup() {
  const queryClient = useQueryClient();
  const setSelectedGroup = useGroupsStore((state) => state.setSelectedGroup);

  const { mutateAsync, isPending } = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateGroupRequestDto }) =>
      GroupsService.updateGroup(id, dto),

    onSuccess: async (_data, { id }) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.groups });

      const groups = queryClient.getQueryData<GroupBase[]>(queryKeys.groups);
      const updatedGroup = groups?.find((gp) => gp.id === id);

      if (updatedGroup) {
        setSelectedGroup(updatedGroup);
      }
    },

    onSettled: (_data, _error, { id }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.groupOverview(id) });
    },

    onError: handleAppError,
  });

  return {
    updateGroup: (id: string, dto: UpdateGroupRequestDto) =>
      mutateAsync({ id, dto }),
    loading: isPending,
  };
}
