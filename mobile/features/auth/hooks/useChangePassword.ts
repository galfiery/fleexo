import { handleAppError } from "@/errors/hooks/useAppError";
import { useMutation } from "@tanstack/react-query";
import type { ChangePasswordRequest } from "@fleexo/shared";
import AuthService from "../services/auth.service";
import { useAuthStore } from "./useAuthStore";

export function useChangePassword() {
  const setToken = useAuthStore((state) => state.setToken);

  const mutation = useMutation({
    mutationFn: async (data: ChangePasswordRequest) => {
      const result = await AuthService.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });

      if (!result) throw new Error("wrong_password");

      // The change revoked every token, this device's included: without the
      // new one, the next request would log the user out.
      if (typeof result === "object") await setToken(result.accessToken);

      return true;
    },

    onError: (error) => {
      handleAppError(error);
    },
  });

  return {
    changePassword: mutation.mutate,
    isLoading: mutation.isPending,
    isSuccess: mutation.isSuccess,
    error: mutation.error,
  };
}
