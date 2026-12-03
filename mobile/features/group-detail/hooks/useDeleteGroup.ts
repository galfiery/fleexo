import { handleAppError } from "@/errors/hooks/useAppError";
import { useMutation } from "@tanstack/react-query";
import GroupsService from "../../groups/services/groups.service";
import { useExitGroup } from "./useExitGroup";

export function useDeleteGroup() {
  const exitGroup = useExitGroup();

  const { mutateAsync, isPending } = useMutation({
    mutationFn: (groupId: string) => GroupsService.deleteGroup(groupId),

    onSuccess: exitGroup,

    onError: handleAppError,
  });

  return {
    deleteGroup: mutateAsync,
    loading: isPending,
  };
}
