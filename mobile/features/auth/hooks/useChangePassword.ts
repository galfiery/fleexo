import { handleAppError } from "@/errors/hooks/useAppError";
import { useMutation } from "@tanstack/react-query";
import type { ChangePasswordRequest } from "@fleexo/shared";
import AuthService from "../services/auth.service";

export function useChangePassword() {
  const mutation = useMutation({
    mutationFn: async (data: ChangePasswordRequest) => {
      const success = await AuthService.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });

      if (!success) throw new Error("wrong_password");

      return success;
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
