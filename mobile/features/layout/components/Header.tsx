import IconButton from "@/components/ui/IconButton";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import { useTheme } from "@/features/theme/useTheme";
import { router } from "expo-router";
import { ArrowLeft, Download, Moon, Settings, Sun } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface HeaderProps {
  title: string;
  backButton?: boolean;
  isEditing?: boolean;
  onEditing?: () => void;
  onSettingsPress?: () => void;
  onDownloadPress?: () => void;
  /** Hidden on the profile section's own screens — notifications are about
   * app activity (groups, subscription, etc.), not account settings. */
  showNotifications?: boolean;
}

export default function Header({
  title,
  backButton = false,
  isEditing = false,
  onEditing,
  onSettingsPress,
  onDownloadPress,
  showNotifications = true,
}: HeaderProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { isDark, toggleTheme, colors } = useTheme();

  return (
    <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
      {/* Left: avatar + theme toggle, or back button */}
      {backButton ? (
        <IconButton
          onPress={() => router.back()}
          style={styles.backButton}
          backgroundColor={colors.headerActionBg}
          icon={<ArrowLeft size={24} color="#ffffff" />}
        />
      ) : (
        <View style={styles.leftContainer}>
          <IconButton
            onPress={toggleTheme}
            style={styles.themeButton}
            backgroundColor={colors.headerActionBg}
            activeOpacity={0.7}
            icon={
              isDark ? (
                <Sun size={18} color={colors.primary} />
              ) : (
                <Moon size={18} color={colors.primaryMuted} />
              )
            }
          />
        </View>
      )}

      {/* Center: logo + title — absolutely positioned so it's always centred over the full row */}
      <View style={styles.centerContainer} pointerEvents="none">
        <Image
          source={require("../../../assets/images/fleexo-logo-official-1.png")}
          style={{ width: 80, height: 25, resizeMode: "contain" }}
        />
        <Text style={[styles.headerTitle, { color: colors.headerTitle }]}>
          {title}
        </Text>
      </View>

      {/* Right: edit / download / settings / notifications — the bell is
          always last, so it's the rightmost action on every header. */}
      <View style={styles.actionsContainer}>
        {onEditing && !isEditing && (
          <TouchableOpacity onPress={onEditing}>
            <Text style={[styles.editButton, { color: colors.primaryLight }]}>
              {t("common.edit")}
            </Text>
          </TouchableOpacity>
        )}
        {onDownloadPress && (
          <IconButton
            style={styles.actionButton}
            backgroundColor={colors.headerActionBg}
            onPress={onDownloadPress}
            icon={<Download size={20} color="#ff6b6b" />}
          />
        )}
        {onSettingsPress && (
          <IconButton
            style={styles.actionButton}
            backgroundColor={colors.headerActionBg}
            onPress={onSettingsPress}
            icon={<Settings size={20} color={colors.primaryMuted} />}
          />
        )}
        {showNotifications && <NotificationBell />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingBottom: 16,
    backgroundColor: "transparent",
  },
  leftContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  centerContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: "400",
    letterSpacing: 0.2,
    marginTop: 4,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  themeButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  editButton: {
    fontSize: 16,
    fontWeight: "600",
  },
  actionsContainer: {
    flexDirection: "row",
    gap: 8,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
