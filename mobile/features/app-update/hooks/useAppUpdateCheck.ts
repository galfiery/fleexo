import Constants from "expo-constants";
import { useCallback, useEffect, useState } from "react";
import { Linking, Platform } from "react-native";
import { APP_STORE_URL, PLAY_STORE_URL } from "../constants/store-links";
import AppUpdateService from "../services/app-update.service";
import {
  fetchStoreVersion,
  isNewerVersion,
} from "../services/version-check.service";

/**
 * Checks the current store listing (iTunes Lookup API on iOS, the public
 * Play Store page on Android) for a newer version than the one installed.
 * Pure JS/HTTP — no native module, so it works in Expo Go. Resolves at
 * most once per app launch and never throws: a failed check (offline,
 * store page unreachable, unparsable HTML, etc.) must not block startup
 * or surface as an app error.
 */
export function useAppUpdateCheck() {
  const [storeVersion, setStoreVersion] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS !== "android" && Platform.OS !== "ios") return;

    const currentVersion = Constants.expoConfig?.version;
    if (!currentVersion) return;

    let cancelled = false;

    (async () => {
      try {
        const latestVersion = await fetchStoreVersion(Platform.OS);
        if (cancelled || !latestVersion) return;
        if (!isNewerVersion(latestVersion, currentVersion)) return;

        const dismissedVersion = await AppUpdateService.getDismissedVersion();
        if (dismissedVersion === latestVersion) return;

        if (!cancelled) setStoreVersion(latestVersion);
      } catch {
        // Ignore — an update check must never surface as an app error.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const dismiss = useCallback(() => {
    if (storeVersion) AppUpdateService.setDismissedVersion(storeVersion);
  }, [storeVersion]);

  const openStore = useCallback(() => {
    Linking.openURL(Platform.OS === "ios" ? APP_STORE_URL : PLAY_STORE_URL);
  }, []);

  return { storeVersion, dismiss, openStore };
}
