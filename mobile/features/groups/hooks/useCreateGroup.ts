import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { queryKeys } from "@/services/queryKeys";
import type { CreateGroupRequest } from "@fleexo/shared";
import GroupsService from "../services/groups.service";

export function useCreateGroup() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (dto: CreateGroupRequest) => GroupsService.createGroup(dto),
    trigger: "onSettled",
    invalidateKeys: [queryKeys.groups],
  });

  return {
    createGroup: mutateAsync,
    loading,
  };
}
