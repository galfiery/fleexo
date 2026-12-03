import { GroupBase } from "@/features/groups/dto/group.dto";
import { useGroupsStore } from "@/features/groups/hooks/useGroupsStore";
import { queryKeys } from "@/services/queryKeys";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";

/** What follows leaving or deleting a group: refresh, reselect, go to list. */
export function useExitGroup() {
  const queryClient = useQueryClient();
  const { setSelectedGroup, clearSelectedGroup } = useGroupsStore();
  const router = useRouter();

  return async () => {
    // `refetchType: "all"` because the groups list usually isn't mounted
    // while on Group Detail: the default refetches active queries only, and
    // the group just left would keep showing up.
    await queryClient.invalidateQueries({
      queryKey: queryKeys.groups,
      refetchType: "all",
    });
    const [nextGroup] =
      queryClient.getQueryData<GroupBase[]>(queryKeys.groups) ?? [];

    if (nextGroup) {
      setSelectedGroup(nextGroup);
    } else {
      clearSelectedGroup();
    }

    router.replace("/(tabs)/groups");
  };
}
