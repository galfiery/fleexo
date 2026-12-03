import { queryKeys } from "@/services/queryKeys";
import { useQuery } from "@tanstack/react-query";
import { GroupOverview } from "../dto/group-overview.dto";
import GroupsService from "../services/groups.service";

export function useGroupOverview(groupId: string) {
  const { data, isLoading, error, refetch } = useQuery<GroupOverview>({
    queryKey: queryKeys.groupOverview(groupId),
    queryFn: () => GroupsService.getGroupOverview(groupId),

    enabled: !!groupId,
  });

  return {
    overview: data ?? null,
    loading: isLoading,
    error: error instanceof Error ? error.message : null,
    reload: refetch,
  };
}
