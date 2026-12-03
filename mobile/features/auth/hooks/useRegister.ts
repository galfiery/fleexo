import { handleAppError } from "@/errors/hooks/useAppError";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { RegisterRequestDto } from "../dto/auth.dto";
import AuthService from "../services/auth.service";
import { useAuthStore } from "./useAuthStore";
import { useRegisterStore } from "./useRegisterStore";

export function useSendVerificationEmail() {
  const router = useRouter();
  const { setFormData } = useRegisterStore();

  const mutation = useMutation({
    mutationFn: (data: RegisterRequestDto) => {
      return AuthService.sendVerificationEmail(data);
    },

    onSuccess: async (_, variables) => {
      setFormData(variables);
      router.push("/(auth)/verify-email");
    },

    onError: (error) => {
      handleAppError(error);
    },
  });

  return {
    sendVerificationEmail: mutation.mutate,
    isLoading: mutation.isPending,
    error: mutation.error,
  };
}

export function useVerifyEmail() {
  const startSession = useAuthStore((state) => state.startSession);
  const { formData, clear } = useRegisterStore();

  const mutation = useMutation({
    mutationFn: ({ token }: { token: string }) => {
      return AuthService.verifyEmailAndRegister(token, formData!);
    },

    onSuccess: async (result) => {
      await startSession(result);
      clear();
    },

    onError: (error) => {
      handleAppError(error);
    },
  });

  return {
    verifyEmail: mutation.mutate,
    isLoading: mutation.isPending,
    error: mutation.error,
  };
}
