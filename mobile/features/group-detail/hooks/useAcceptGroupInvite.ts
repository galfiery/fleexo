import { useGroups } from "@/features/groups/hooks/useGroups";
import GroupsService from "../../groups/services/groups.service";

/**
 * Joins the group an invite token belongs to; returns the group id.
 * No loading state: AcceptInviteScreen shows its spinner until it navigates
 * away or shows an error.
 */
export function useAcceptGroupInvite() {
  const { reload } = useGroups();

  const acceptInvite = async (token: string): Promise<string> => {
    const group = await GroupsService.acceptInvite(token);
    await reload();
    return group.id;
  };

  return { acceptInvite };
}
