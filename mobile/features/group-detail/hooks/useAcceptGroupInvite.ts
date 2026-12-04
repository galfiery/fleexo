import { useGroups } from "@/features/groups/hooks/useGroups";
import { useState } from "react";
import GroupsService from "../../groups/services/groups.service";

/** Joins the group an invite token belongs to; returns the group id. */
export function useAcceptGroupInvite() {
  const { reload } = useGroups();
  const [loading, setLoading] = useState(false);

  const acceptInvite = async (token: string): Promise<string> => {
    setLoading(true);

    try {
      const group = await GroupsService.acceptInvite(token);
      await reload();
      return group.id;
    } finally {
      setLoading(false);
    }
  };

  return {
    acceptInvite,
    loading,
  };
}
