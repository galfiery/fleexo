import IconButton from "@/components/ui/IconButton";
import { useTheme } from "@/features/theme/useTheme";
import { Bell } from "lucide-react-native";
import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useUnreadNotificationsCount } from "../hooks/useNotifications";
import { NotificationPanel } from "./NotificationPanel";

const MAX_BADGE_COUNT = 9;

/** The notification bell + its dropdown panel — mounted at the far right of
 * every screen header (see Header.tsx and GroupDetailHeader.tsx). Self
 * contained: owns its own open/closed state and Modal, so dropping it into
 * a header is a one-line addition wherever a header exists. */
export function NotificationBell() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const { data } = useUnreadNotificationsCount();
  const unreadCount = data?.count ?? 0;

  return (
    <>
      <IconButton
        style={styles.button}
        backgroundColor={colors.headerActionBg}
        onPress={() => setVisible(true)}
        activeOpacity={0.7}
        icon={
          <>
            <Bell size={20} color={colors.primaryMuted} />
            {unreadCount > 0 && (
              <View style={[styles.badge, { borderColor: colors.containerBg }]}>
                <Text style={styles.badgeText}>
                  {unreadCount > MAX_BADGE_COUNT
                    ? `${MAX_BADGE_COUNT}+`
                    : unreadCount}
                </Text>
              </View>
            )}
          </>
        }
      />

      {/* Rendered conditionally, not just hidden via `visible` — RN's Modal
          keeps its children mounted in the tree even while closed, which
          would otherwise leave NotificationPanel's query mounted (and its
          data going stale) for the component's entire lifetime instead of
          only while the panel is actually open. */}
      {visible && (
        <Modal
          visible
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setVisible(false)}
        >
          <Pressable
            style={[
              styles.overlay,
              {
                backgroundColor: isDark
                  ? "rgba(10, 4, 30, 0.75)"
                  : "rgba(60, 40, 100, 0.2)",
              },
            ]}
            onPress={() => setVisible(false)}
          >
            <Pressable style={[styles.panelWrapper, { top: insets.top + 64 }]}>
              <NotificationPanel />
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "700",
  },
  overlay: {
    flex: 1,
  },
  panelWrapper: {
    position: "absolute",
    right: 16,
    width: 320,
    maxWidth: "88%",
  },
});
