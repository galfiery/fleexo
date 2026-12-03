import { UserBase } from "@/features/auth/dto/user.dto";
import { queryKeys } from "@/services/queryKeys";
import { useQuery } from "@tanstack/react-query";
import GroupsService from "../../groups/services/groups.service";

export function useGroupUsers(groupId: string | null | undefined) {
  const { data, isLoading, error, refetch } = useQuery<UserBase[]>({
    queryKey: queryKeys.groupUsers(groupId),

    queryFn: () => GroupsService.getGroupUsers(groupId!),

    enabled: !!groupId,

    placeholderData: (previousData) => previousData,
  });

  return {
    groupUsers: data ?? [],
    loading: isLoading,
    error: error instanceof Error ? error.message : null,
    reload: refetch,
  };
}
