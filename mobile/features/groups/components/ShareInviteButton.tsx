import { getGroupInviteUrl } from "@/constants/urls";
import {
  useCreateGroupInvite,
  useRevokeGroupInvites,
} from "@/features/group-detail/hooks/useGroupInvites";
import { useTheme } from "@/features/theme/useTheme";
import { confirmDelete } from "@/utils/confirmDelete";
import { t } from "i18next";
import { ChevronRight, Share } from "lucide-react-native";
import React from "react";
import {
  ActivityIndicator,
  Share as ShareLink,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface ShareInviteButtonProps {
  groupId: string;
  /** The owner can also disable every invite link already shared. */
  isOwner?: boolean;
}

const ShareInviteButton: React.FC<ShareInviteButtonProps> = ({
  groupId,
  isOwner = false,
}) => {
  const { colors } = useTheme();
  const { createInvite, loading } = useCreateGroupInvite();
  const { revokeInvites, loading: revoking } = useRevokeGroupInvites();

  const handleShare = async () => {
    // Every share gets its own single-use link.
    let token: string;
    try {
      ({ token } = await createInvite(groupId));
    } catch {
      return; // already reported by the mutation
    }

    try {
      const appLink = getGroupInviteUrl(token);
      const title = t("forms.group.share.title");
      const message = t("forms.group.share.message");
      const expiryNote = t("forms.group.share.expiryNote");

      await ShareLink.share({
        message: `${message}\n${expiryNote}\n\n${appLink}`,
        title,
      });
    } catch (error) {
      console.error("Error while sharing the invite link:", error);
    }
  };

  const handleRevoke = () =>
    confirmDelete({
      title: t("forms.group.invite.revokeTitle"),
      message: t("forms.group.invite.revokeMessage"),
      confirmLabel: t("forms.group.invite.revokeConfirm"),
      cancelLabel: t("common.cancel"),
      onConfirm: () => {
        revokeInvites(groupId).catch(() => {
          // already reported by the mutation
        });
      },
    });

  return (
    <View style={styles.wrapper}>
      <TouchableOpacity
        style={[
          styles.card,
          { backgroundColor: colors.glassBg, borderColor: colors.borderCard },
        ]}
        onPress={handleShare}
        disabled={loading}
        activeOpacity={0.7}
      >
        <View style={styles.iconContainer}>
          {loading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Share size={18} color="#7C3AED" />
          )}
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

      {isOwner && (
        <TouchableOpacity
          onPress={handleRevoke}
          disabled={revoking}
          activeOpacity={0.7}
          style={styles.revoke}
        >
          <Text style={[styles.revokeText, { color: colors.error }]}>
            {t("forms.group.invite.revokeLinks")}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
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
  revoke: {
    alignSelf: "center",
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  revokeText: {
    fontSize: 12,
    fontWeight: "600",
  },
});

export default ShareInviteButton;
