import { handleAppError } from "@/errors/hooks/useAppError";
import { useMutation } from "@tanstack/react-query";
import { useEffect } from "react";

import AuthService from "../services/auth.service";
import { useAuthStore } from "./useAuthStore";

const WEB_CLIENT_ID =
  "776169445798-smdn48h9tvefcvvmjktu7i5ci5v127u5.apps.googleusercontent.com";

let GoogleSignin: any = null;
let statusCodes: any = null;

try {
  const module = require("@react-native-google-signin/google-signin");
  GoogleSignin = module.GoogleSignin;
  statusCodes = module.statusCodes;
} catch {
  // Expo Go — modulo nativo non disponibile
}

export function useGoogleLogin() {
  const startSession = useAuthStore((state) => state.startSession);

  useEffect(() => {
    if (!GoogleSignin) return;

    GoogleSignin.configure({
      webClientId: WEB_CLIENT_ID,
      offlineAccess: false,
      scopes: [
        "https://www.googleapis.com/auth/userinfo.email",
        "https://www.googleapis.com/auth/userinfo.profile",
      ],
    });
  }, []);

  const mutation = useMutation({
    mutationFn: async (idToken: string) => {
      return AuthService.googleLogin(idToken);
    },
    onSuccess: startSession,
    onError: (error) => {
      handleAppError(error);
    },
  });

  const signIn = async () => {
    if (!GoogleSignin) {
      console.warn("Google Sign-In non disponibile su Expo Go");
      return;
    }

    try {
      await GoogleSignin.hasPlayServices();

      const userInfo = await GoogleSignin.signIn();

      const idToken = userInfo.data?.idToken;

      if (!idToken) {
        throw new Error("No idToken received from Google");
      }

      mutation.mutate(idToken);
    } catch (e: any) {
      if (e.code === statusCodes?.SIGN_IN_CANCELLED) return;
      if (e.code === statusCodes?.IN_PROGRESS) return;
      handleAppError(e);
    }
  };

  return {
    signIn,
    isLoading: mutation.isPending,
    error: mutation.error,
  };
}
