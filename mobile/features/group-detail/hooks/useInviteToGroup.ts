import { handleAppError } from "@/errors/hooks/useAppError";
import { useGroups } from "@/features/groups/hooks/useGroups";
import { useState } from "react";
import GroupsService from "../../groups/services/groups.service";

export function useInviteToGroup() {
  const { reload } = useGroups();
  const [loading, setLoading] = useState(false);

  const inviteToGroup = async (groupId: string) => {
    setLoading(true);

    try {
      await GroupsService.inviteToGroup(groupId);
      await reload();
    } catch (err) {
      handleAppError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    inviteToGroup,
    loading,
  };
}
