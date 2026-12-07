import type { AppVersionRequest } from "@fleexo/shared";
import { api } from "@/services/api";

class UsersService {
  /** Records the app version this device is currently running against
   * `users.app_version`. Called once per app open by AppVersionSync. */
  async updateAppVersion(appVersion: string): Promise<void> {
    await api.patch("/users/app-version", {
      appVersion,
    } satisfies AppVersionRequest);
  }
}

export default new UsersService();
