import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { t } from "i18next";
import Toast from "react-native-toast-message";
import GroupsService from "../../groups/services/groups.service";

/** Creates a new single-use invite link token for a group. */
export function useCreateGroupInvite() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (groupId: string) => GroupsService.createInvite(groupId),
    // Invites aren't cached anywhere.
    invalidateKeys: [],
  });

  return { createInvite: mutateAsync, loading };
}

/** Owner only: disables every pending invite link of a group. */
export function useRevokeGroupInvites() {
  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (groupId: string) => GroupsService.revokeInvites(groupId),
    invalidateKeys: [],
    onSuccess: () =>
      Toast.show({
        type: "success",
        text1: t("forms.group.invite.revokeSuccess"),
      }),
  });

  return { revokeInvites: mutateAsync, loading };
}
