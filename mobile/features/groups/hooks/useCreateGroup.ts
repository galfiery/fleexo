import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { queryKeys } from "@/services/queryKeys";
import { CreateGroupRequestDto } from "../dto/create-group.dto";
import GroupsService from "../services/groups.service";

export function useCreateGroup() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (dto: CreateGroupRequestDto) => GroupsService.createGroup(dto),
    trigger: "onSettled",
    invalidateKeys: [queryKeys.groups],
  });

  return {
    createGroup: mutateAsync,
    loading,
  };
}
