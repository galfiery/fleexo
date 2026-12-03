import { AppError } from "@/errors/AppError";
import { handleAppError } from "@/errors/hooks/useAppError";
import { useMutation } from "@tanstack/react-query";
import { t } from "i18next";
import Toast from "react-native-toast-message";
import GroupsService from "../../groups/services/groups.service";
import { useExitGroup } from "./useExitGroup";

export function useLeaveGroup() {
  const exitGroup = useExitGroup();

  const { mutateAsync, isPending } = useMutation({
    mutationFn: (groupId: string) => GroupsService.leaveGroup(groupId),

    onSuccess: exitGroup,

    onError: (error) => {
      // The only way this mutation 403s is the owner-with-no-other-members
      // guard in leaveGroup() — every other rejection uses a different
      // status. Surface that specific reason instead of a generic error.
      if (error instanceof AppError && error.status === 403) {
        Toast.show({
          type: "error",
          text1: t("common.error"),
          text2: t("common.leaveGroupAlert.ownerSoleMemberError"),
        });
        return;
      }
      handleAppError(error);
    },
  });

  return {
    leaveGroup: mutateAsync,
    loading: isPending,
  };
}
