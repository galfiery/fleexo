import { hasApiErrorCode } from "@/errors/hasApiErrorCode";
import { handleAppError } from "@/errors/hooks/useAppError";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { AUTH_ERROR_CODES } from "@fleexo/shared";
import AuthService from "../services/auth.service";

const isInvalidLink = (error: unknown) =>
  hasApiErrorCode(error, AUTH_ERROR_CODES.invalidResetToken);

export function useResetPassword() {
  const router = useRouter();

  const mutation = useMutation({
    mutationFn: (data: { token: string; newPassword: string }) =>
      AuthService.resetPassword(data),
    onSuccess: () => router.replace("/(auth)/login"),
    onError: (error) => {
      if (!isInvalidLink(error)) handleAppError(error);
    },
  });

  const errorKey = !mutation.error
    ? null
    : isInvalidLink(mutation.error)
      ? "forms.password.invalidToken"
      : "forms.password.error";

  return {
    resetPassword: mutation.mutate,
    isLoading: mutation.isPending,
    errorKey,
  };
}
