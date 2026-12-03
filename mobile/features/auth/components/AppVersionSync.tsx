import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";
import Constants from "expo-constants";

import { useAuthStore } from "../hooks/useAuthStore";
import UsersService from "../services/users.service";

/**
 * Renderless: reports the running app version to the backend
 * (`users.app_version`) every time the app opens, for whoever is logged in.
 * Mounted once in app/_layout.tsx, next to PurchasesSync.
 *
 * Reads `Constants.expoConfig?.version` with the same `"1.0.0"` fallback as
 * AboutScreen's version display, so `users.app_version` always matches what
 * the user sees under Profile > About — that's the source of truth here,
 * not the native build's own Info.plist/AndroidManifest version.
 *
 * "Opens" covers both a cold start (userId becomes available once
 * useAuthStore's persisted session loads) and every later resume from the
 * background — the two effects below, respectively. Best-effort: a failed
 * report is silently dropped rather than retried immediately; it'll just
 * report again next open.
 */
export function AppVersionSync() {
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const userIdRef = useRef<string | null>(null);
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);

  const report = useCallback(() => {
    if (!userIdRef.current) return;

    const appVersion = Constants.expoConfig?.version || "1.0.0";

    UsersService.updateAppVersion(appVersion).catch((error) => {
      console.warn("AppVersionSync: failed to report app version", error);
    });
  }, []);

  // Cold start (or a fresh login within the same app session).
  useEffect(() => {
    if (userId) report();
  }, [userId, report]);

  // Every later "open" — resuming from the background/inactive.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (
        appState.current?.match(/inactive|background/) &&
        nextState === "active"
      ) {
        report();
      }
      appState.current = nextState;
    });
    return () => subscription.remove();
  }, [report]);

  return null;
}
