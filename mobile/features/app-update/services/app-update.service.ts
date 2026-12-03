import AsyncStorage from "@react-native-async-storage/async-storage";

const DISMISSED_VERSION_KEY = "app-update-dismissed-version";

class AppUpdateService {
  async getDismissedVersion(): Promise<string | null> {
    return AsyncStorage.getItem(DISMISSED_VERSION_KEY);
  }

  async setDismissedVersion(version: string): Promise<void> {
    await AsyncStorage.setItem(DISMISSED_VERSION_KEY, version);
  }
}

export default new AppUpdateService();
