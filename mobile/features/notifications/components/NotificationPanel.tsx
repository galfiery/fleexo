import { useTheme } from "@/features/theme/useTheme";
import { BellOff } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { NotificationView } from "../dto/notification.dto";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsQuery,
} from "../hooks/useNotifications";
import { formatNotificationTime } from "../utils/formatNotificationTime";

export function NotificationPanel() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { data: notifications = [], isLoading } = useNotificationsQuery(true);
  const markAsRead = useMarkNotificationRead();
  const markAllAsRead = useMarkAllNotificationsRead();

  const hasUnread = notifications.some((n) => !n.isRead);

  const handlePressNotification = (notification: NotificationView) => {
    if (!notification.isRead) markAsRead.mutate(notification.id);
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.dropdownBg, borderColor: colors.border },
      ]}
    >
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.dropdownTitle }]}>
          {t("notifications.title")}
        </Text>
        {hasUnread && (
          <TouchableOpacity
            onPress={() => markAllAsRead.mutate()}
            disabled={markAllAsRead.isPending}
          >
            <Text style={[styles.markAllText, { color: colors.primary }]}>
              {t("notifications.markAllRead")}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : notifications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <BellOff size={26} color={colors.textMuted} />
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            {t("notifications.empty")}
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.list}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          {notifications.map((notification, index) => (
            <TouchableOpacity
              key={notification.id}
              style={[
                styles.row,
                index !== notifications.length - 1 && [
                  styles.rowBorder,
                  { borderBottomColor: colors.border },
                ],
                !notification.isRead && {
                  backgroundColor: colors.primary + "0F",
                },
              ]}
              onPress={() => handlePressNotification(notification)}
              activeOpacity={0.7}
            >
              <View style={styles.dotContainer}>
                {!notification.isRead && (
                  <View
                    style={[
                      styles.unreadDot,
                      { backgroundColor: colors.primary },
                    ]}
                  />
                )}
              </View>
              <View style={styles.rowTextContainer}>
                <Text
                  style={[
                    styles.message,
                    {
                      color: notification.isRead
                        ? colors.textSecondary
                        : colors.dropdownTitle,
                    },
                  ]}
                >
                  {notification.message}
                </Text>
                <Text style={[styles.time, { color: colors.textMuted }]}>
                  {formatNotificationTime(notification.createdAt, t)}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
    maxHeight: 420,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
  },
  markAllText: {
    fontSize: 12,
    fontWeight: "600",
  },
  loader: {
    paddingVertical: 28,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 28,
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
  },
  list: {
    maxHeight: 360,
  },
  row: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  rowBorder: {
    borderBottomWidth: 1,
  },
  dotContainer: {
    width: 8,
    alignItems: "center",
    paddingTop: 5,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  rowTextContainer: {
    flex: 1,
  },
  message: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
  },
  time: {
    fontSize: 11,
    marginTop: 3,
  },
});
