import { handleAppError } from "@/errors/hooks/useAppError";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import AuthService from "../services/auth.service";

const INVALID_TOKEN = "invalid_token";

export function useResetPassword() {
  const router = useRouter();

  const mutation = useMutation({
    mutationFn: async (data: { token: string; newPassword: string }) => {
      const success = await AuthService.resetPassword(data);
      if (!success) throw new Error(INVALID_TOKEN);
      return success;
    },
    onSuccess: () => router.replace("/(auth)/login"),
    onError: (error) => {
      if (error.message !== INVALID_TOKEN) handleAppError(error);
    },
  });

  const errorKey = !mutation.error
    ? null
    : mutation.error.message === INVALID_TOKEN
      ? "forms.password.invalidToken"
      : "forms.password.error";

  return {
    resetPassword: mutation.mutate,
    isLoading: mutation.isPending,
    errorKey,
  };
}
