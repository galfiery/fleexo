import { UserDetail } from "@/features/auth/dto/user.dto";
import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { useState } from "react";
import type { UpdateUserSettingsRequest } from "@fleexo/shared";
import UserSettingsService from "../services/user-settings.service";

export function useUpdateUserSettings() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setUser } = useAuthStore();

  const updateUserSettings = async (
    payload: UpdateUserSettingsRequest,
  ): Promise<UserDetail | null> => {
    try {
      setLoading(true);
      const updated = await UserSettingsService.updateUserSettings(payload);
      setUser(updated);
      return updated;
    } catch (err: any) {
      setError(err.message ?? "Errore durante l'aggiornamento");
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    updateUserSettings,
    loading,
    error,
  };
}
