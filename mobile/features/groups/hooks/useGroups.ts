import { queryKeys } from "@/services/queryKeys";
import { useQueryClient } from "@tanstack/react-query";
import { useGroupsQuery } from "./useGroupsQuery";
import { useGroupsStore } from "./useGroupsStore";

export function useGroups() {
  const queryClient = useQueryClient();

  const { data: groups = [], isLoading, error } = useGroupsQuery();

  const { selectedGroup, setSelectedGroup, clearSelectedGroup } =
    useGroupsStore();

  const reload = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.groups });
  };

  return {
    groups,
    loading: isLoading,
    error: error instanceof Error ? error.message : null,
    selectedGroup,
    selectGroup: setSelectedGroup,
    clearSelectedGroup,
    reload,
  };
}
