import { AppModalProvider } from "@/components/modals/context/AppModalContext";
import { AppUpdateChecker } from "@/features/app-update/components/AppUpdateChecker";
import { AppVersionSync } from "@/features/auth/components/AppVersionSync";
import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { LanguageProvider } from "@/features/languages/context/LanguageContext";
import { initI18n } from "@/features/languages/i18n";
import { PaywallHost } from "@/features/subscription/components/PaywallHost";
import { PurchasesSync } from "@/features/subscription/components/PurchasesSync";
import { useTheme } from "@/features/theme/useTheme";
import { queryClient } from "@/services/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { StatusBar } from "react-native";
import Toast from "react-native-toast-message";

function ThemedStatusBar() {
  const { colors } = useTheme();
  return <StatusBar barStyle={colors.statusBar} />;
}

export default function RootLayout() {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);

  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    Promise.all([initI18n(), useAuthStore.getState().loadToken()])
      .catch((e) => console.error("Errore durante il bootstrap:", e))
      .finally(() => {
        if (!cancelled) setIsReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!isReady) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AppModalProvider>
          <ThemedStatusBar />
          <AppUpdateChecker />
          <AppVersionSync />
          <PurchasesSync />
          <PaywallHost />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={isLoggedIn}>
              <Stack.Screen name="(tabs)" />
            </Stack.Protected>

            <Stack.Protected guard={!isLoggedIn}>
              <Stack.Screen name="(auth)" />
            </Stack.Protected>

            <Stack.Screen name="reset-password" />
            <Stack.Screen name="invite" />
          </Stack>
        </AppModalProvider>
        <Toast />
      </LanguageProvider>
    </QueryClientProvider>
  );
}
