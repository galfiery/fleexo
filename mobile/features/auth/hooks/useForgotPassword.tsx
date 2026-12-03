import { handleAppError } from "@/errors/hooks/useAppError";
import { useMutation } from "@tanstack/react-query";
import AuthService from "../services/auth.service";

export function useForgotPassword() {
  const mutation = useMutation({
    mutationFn: (email: string) => AuthService.forgotPassword(email),
    onError: (error) => handleAppError(error),
  });

  return {
    forgotPassword: mutation.mutate,
    isLoading: mutation.isPending,
    isSuccess: mutation.isSuccess,
    error: mutation.error,
    reset: mutation.reset,
  };
}
