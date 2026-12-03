import { useEffect, useState } from "react";
import { UserSettings } from "../dto/user-settings.dto";
import UserSettingsService from "../services/user-settings.service";

export function useUserSettings() {
  const [userSettings, setUserSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUserSettings = async () => {
    try {
      setLoading(true);
      const data = await UserSettingsService.getUserSettings();
      setUserSettings(data);
    } catch (err: any) {
      setError(err.message ?? "Errore durante il caricamento");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUserSettings();
  }, []);

  return {
    userSettings,
    loading,
    error,
    reload: loadUserSettings,
  };
}
