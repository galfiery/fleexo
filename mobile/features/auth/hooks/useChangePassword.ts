import { hasApiErrorCode } from "@/errors/hasApiErrorCode";
import { handleAppError } from "@/errors/hooks/useAppError";
import { useMutation } from "@tanstack/react-query";
import { AUTH_ERROR_CODES, type ChangePasswordRequest } from "@fleexo/shared";
import AuthService from "../services/auth.service";
import { useAuthStore } from "./useAuthStore";

const isWrongPassword = (error: unknown) =>
  hasApiErrorCode(error, AUTH_ERROR_CODES.wrongPassword);

export function useChangePassword() {
  const setToken = useAuthStore((state) => state.setToken);

  const mutation = useMutation({
    mutationFn: async (data: ChangePasswordRequest) => {
      const { accessToken } = await AuthService.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });

      // The change revoked every token, this device's included: without the
      // new one, the next request would log the user out.
      await setToken(accessToken);
    },

    // The form shows a wrong current password itself.
    onError: (error) => {
      if (!isWrongPassword(error)) handleAppError(error);
    },
  });

  const errorKey = !mutation.error
    ? null
    : isWrongPassword(mutation.error)
      ? "forms.password.wrongCurrent"
      : "forms.password.error";

  return {
    changePassword: mutation.mutate,
    isLoading: mutation.isPending,
    isSuccess: mutation.isSuccess,
    errorKey,
  };
}
