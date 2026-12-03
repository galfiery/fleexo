import { queryKeys } from "@/services/queryKeys";
import { useQuery } from "@tanstack/react-query";
import { GroupBase } from "../dto/group.dto";
import GroupsService from "../services/groups.service";

export const useGroupsQuery = () => {
  return useQuery<GroupBase[]>({
    queryKey: queryKeys.groups,
    queryFn: GroupsService.getUserGroupsOverview,
  });
};
