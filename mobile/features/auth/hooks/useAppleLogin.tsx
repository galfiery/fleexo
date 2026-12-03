import { useMutation } from "@tanstack/react-query";
import * as AppleAuthentication from "expo-apple-authentication";
import { useEffect, useState } from "react";

import { handleAppError } from "@/errors/hooks/useAppError";
import AuthService from "../services/auth.service";
import { useAuthStore } from "./useAuthStore";

interface AppleLoginPayload {
  identityToken: string;
  firstName?: string;
  lastName?: string;
}

export function useAppleLogin() {
  const startSession = useAuthStore((state) => state.startSession);
  const [isAvailable, setIsAvailable] = useState(false);

  useEffect(() => {
    AppleAuthentication.isAvailableAsync()
      .then(setIsAvailable)
      .catch(() => setIsAvailable(false));
  }, []);

  const mutation = useMutation({
    mutationFn: async (payload: AppleLoginPayload) => {
      return AuthService.appleLogin(
        payload.identityToken,
        payload.firstName,
        payload.lastName,
      );
    },
    onSuccess: startSession,
    onError: (error) => {
      handleAppError(error);
    },
  });

  const signIn = async () => {
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (!credential.identityToken) {
        throw new Error("No identityToken received from Apple");
      }

      mutation.mutate({
        identityToken: credential.identityToken,
        firstName: credential.fullName?.givenName ?? undefined,
        lastName: credential.fullName?.familyName ?? undefined,
      });
    } catch (e: any) {
      if (e.code === "ERR_REQUEST_CANCELED") return;
      handleAppError(e);
    }
  };

  return {
    signIn,
    isLoading: mutation.isPending,
    error: mutation.error,
    isAvailable,
  };
}
