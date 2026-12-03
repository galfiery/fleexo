import AsyncStorage from "@react-native-async-storage/async-storage";

const LAST_SHOWN_AT_KEY = "rating_prompt_last_shown_at";

/**
 * Local-only persistence for the rating prompt's cooldown. Mirrors
 * features/app-update/services/app-update.service.ts's shape and its use of
 * AsyncStorage — the app's existing convention for this kind of lightweight,
 * device-local flag. No backend involvement.
 */
class RatingPromptService {
  async getLastShownAt(): Promise<string | null> {
    return AsyncStorage.getItem(LAST_SHOWN_AT_KEY);
  }

  async setLastShownAt(isoDate: string): Promise<void> {
    await AsyncStorage.setItem(LAST_SHOWN_AT_KEY, isoDate);
  }
}

export default new RatingPromptService();
