import { api } from "@/services/api";
import { NotificationView, UnreadCountResponse } from "../dto/notification.dto";

class NotificationsService {
  async getAll(lang: string): Promise<NotificationView[]> {
    const response = await api.get("/notifications", { params: { lang } });
    return response.data;
  }

  async getUnreadCount(): Promise<UnreadCountResponse> {
    const response = await api.get("/notifications/unread-count");
    return response.data;
  }

  async markAsRead(id: string): Promise<void> {
    await api.patch(`/notifications/${id}/read`);
  }

  async markAllAsRead(): Promise<void> {
    await api.patch("/notifications/read-all");
  }
}

export default new NotificationsService();
