import { UserDetail } from "@/features/auth/dto/user.dto";
import { api } from "@/services/api";
import { UpdateUserSettingsDto, UserSettings } from "../dto/user-settings.dto";

class UserSettingsService {
  async getUserSettings(): Promise<UserSettings> {
    const response = await api.get("/user-settings");
    return response.data;
  }

  async updateUserSettings(
    payload: UpdateUserSettingsDto,
  ): Promise<UserDetail> {
    const response = await api.patch("/user-settings", payload);
    return response.data;
  }
}

export default new UserSettingsService();
