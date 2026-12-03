import IconButton from "@/components/ui/IconButton";
import { UserBase } from "@/features/auth/dto/user.dto";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import { useTheme } from "@/features/theme/useTheme";
import { useRouter } from "expo-router";
import { ArrowLeft, LogOut, MoreHorizontal } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { MemberAvatarStack } from "./MemberAvatarStack";

interface GroupDetailHeaderProps {
  id: string;
  name: string;
  icon: string;
  color: string;
  members: UserBase[];
  isOwner: boolean;
  onSettingsPress?: () => void;
  onLeaveGroup?: () => void;
  leaveGroupLoading?: boolean;
}

export default function GroupDetailHeader({
  id,
  name,
  icon,
  color,
  members,
  isOwner = true,
  onSettingsPress,
  onLeaveGroup,
  leaveGroupLoading = false,
}: GroupDetailHeaderProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <IconButton
          onPress={() => router.back()}
          style={styles.navButton}
          backgroundColor={colors.headerActionBg}
          icon={<ArrowLeft size={22} color={colors.primaryMuted} />}
        />

        <View style={styles.spacer} />

        {onLeaveGroup && (
          <IconButton
            style={styles.navButton}
            backgroundColor={colors.headerActionBg}
            onPress={onLeaveGroup}
            disabled={leaveGroupLoading}
            icon={<LogOut size={20} color="#ef4444" />}
          />
        )}

        {isOwner && onSettingsPress && (
          <IconButton
            style={styles.navButton}
            backgroundColor={colors.headerActionBg}
            onPress={onSettingsPress}
            icon={<MoreHorizontal size={20} color={colors.primaryMuted} />}
          />
        )}

        <NotificationBell />
      </View>

      <View style={styles.heroRow}>
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: color + "33", shadowColor: color },
          ]}
        >
          <Text style={styles.icon}>{icon}</Text>
        </View>

        <View style={styles.textInfo}>
          <Text
            style={[styles.name, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {name}
          </Text>

          <View style={styles.membersRow}>
            <MemberAvatarStack members={members} max={4} size={24} />
            <Text style={[styles.membersText, { color: colors.primaryMuted }]}>
              {members.length} {t("common.members")}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "transparent",
    paddingTop: 16,
    paddingHorizontal: 24,
    paddingBottom: 20,
    gap: 16,
  },

  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  spacer: {
    flex: 1,
  },

  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },

  heroRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },

  icon: {
    fontSize: 30,
  },

  textInfo: {
    flex: 1,
    gap: 8,
  },

  name: {
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: 0.2,
  },

  membersRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  membersText: {
    fontSize: 12,
    fontWeight: "600",
  },
});
