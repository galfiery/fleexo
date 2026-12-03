import { useCallback } from "react";
import { Linking, Platform } from "react-native";
import dayjs from "dayjs";
import * as StoreReview from "expo-store-review";

import {
  APP_STORE_URL,
  PLAY_STORE_URL,
} from "@/features/app-update/constants/store-links";
import RatingPromptService from "../services/rating-prompt.service";
import {
  COOLDOWN_DAYS,
  MIN_ACCOUNT_AGE_DAYS,
  MIN_MEANINGFUL_ACTIONS,
} from "../constants/rating-constants";

/**
 * Single place responsible for whether/how Fleexo asks a user to rate the
 * app. Screens never touch eligibility rules, storage, or the native review
 * API directly — they only ever call the three methods below with data they
 * already have (see useOverviewScreen.tsx for the trigger site).
 */
export function useAppRating() {
  const isEligible = useCallback(
    async (
      accountCreatedAt: Date | string,
      meaningfulActionCount: number,
    ): Promise<boolean> => {
      if (meaningfulActionCount < MIN_MEANINGFUL_ACTIONS) return false;

      const accountAgeDays = dayjs().diff(dayjs(accountCreatedAt), "day");
      if (accountAgeDays < MIN_ACCOUNT_AGE_DAYS) return false;

      const lastShownAt = await RatingPromptService.getLastShownAt();
      if (lastShownAt) {
        const daysSinceLastShown = dayjs().diff(dayjs(lastShownAt), "day");
        if (daysSinceLastShown < COOLDOWN_DAYS) return false;
      }

      return true;
    },
    [],
  );

  /** Starts the 30-day cooldown. Called once the prompt is actually shown —
   * not tied to which button the user eventually taps. */
  const markPromptShown = useCallback(async () => {
    await RatingPromptService.setLastShownAt(new Date().toISOString());
  }, []);

  /**
   * Asks the platform to *consider* showing its native review UI. This is
   * never guaranteed to result in a visible dialog (Apple/Google both apply
   * their own frequency limits we have no visibility into or control over)
   * — see module docs on requestReview(). Never throws; a failure here must
   * never surface to the user or break the app.
   */
  const requestRating = useCallback(async () => {
    if (__DEV__) {
      // Expo Go / dev client have no native review module, and we don't
      // want to accidentally open a real store listing while testing.
      console.log(
        "[useAppRating] Development fallback — native review would be requested here.",
      );
      return;
    }

    try {
      const available = await StoreReview.isAvailableAsync();
      if (available) {
        await StoreReview.requestReview();
        return;
      }

      // Rare in production (e.g. unsupported OS version) — fall back to the
      // store listing itself rather than doing nothing.
      const url = Platform.OS === "ios" ? APP_STORE_URL : PLAY_STORE_URL;
      await Linking.openURL(url);
    } catch {
      // Swallow — see module docs. Never crash, never retry immediately.
    }
  }, []);

  return { isEligible, markPromptShown, requestRating };
}
