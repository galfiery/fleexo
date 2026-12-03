import { handleAppError } from "@/errors/hooks/useAppError";
import { useMutation } from "@tanstack/react-query";
import AuthService from "../services/auth.service";
import { useAuthStore } from "./useAuthStore";

export function useLogin() {
  const startSession = useAuthStore((state) => state.startSession);

  const mutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) => {
      return AuthService.login(email, password);
    },

    onSuccess: startSession,

    onError: (error) => {
      handleAppError(error);
    },
  });

  return {
    login: mutation.mutate,
    isLoading: mutation.isPending,
    error: mutation.error,
  };
}
