import { getGroupInviteUrl } from "@/constants/urls";
import { useTheme } from "@/features/theme/useTheme";
import { t } from "i18next";
import { ChevronRight, Share } from "lucide-react-native";
import React from "react";
import {
  Share as ShareLink,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface ShareInviteButtonProps {
  groupId: string;
}

const ShareInviteButton: React.FC<ShareInviteButtonProps> = ({ groupId }) => {
  const { colors } = useTheme();

  const handleShare = async () => {
    try {
      const appLink = getGroupInviteUrl(groupId);
      const title = t("forms.group.share.title");
      const message = t("forms.group.share.message");

      await ShareLink.share({
        message: `${message}\n\n${appLink}`,
        title,
      });
    } catch (error) {
      console.error("Errore durante la condivisione:", error);
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.card,
        { backgroundColor: colors.glassBg, borderColor: colors.borderCard },
      ]}
      onPress={handleShare}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <Share size={18} color="#7C3AED" />
      </View>

      <View style={styles.textContainer}>
        <Text
          style={[styles.title, { color: colors.textPrimary }]}
          numberOfLines={1}
        >
          {t("forms.group.shareLink")}
        </Text>
        <Text
          style={[styles.subtitle, { color: colors.textSecondary }]}
          numberOfLines={1}
        >
          {t("forms.group.shareLinkSubtitle")}
        </Text>
      </View>

      <ChevronRight size={18} color={colors.textMuted} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(168, 85, 247, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  textContainer: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 14,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 12,
    fontWeight: "500",
  },
});

export default ShareInviteButton;
