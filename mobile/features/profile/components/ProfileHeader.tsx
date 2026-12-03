import Avatar from "@/components/ui/Avatar";
import GlassCard from "@/components/ui/GlassCard";
import { UserDetail } from "@/features/auth/dto/user.dto";
import { getInitials } from "@/features/auth/utils/user-display";
import { BillingPeriod } from "@/features/subscription/dto/subscription.dto";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, TouchableOpacity } from "react-native";

interface ProfileHeaderProps {
  user: UserDetail;
  isPremium?: boolean;
  billingPeriod?: BillingPeriod | null;
  onPressPlanBadge?: () => void;
}

export default function ProfileHeader({
  user,
  isPremium,
  billingPeriod,
  onPressPlanBadge,
}: ProfileHeaderProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const badgeLabel = !isPremium
    ? t("pages.profile.subscription.badgeFree")
    : billingPeriod === BillingPeriod.YEARLY
      ? t("pages.profile.subscription.badgePremiumYearly")
      : billingPeriod === BillingPeriod.MONTHLY
        ? t("pages.profile.subscription.badgePremiumMonthly")
        : t("pages.profile.subscription.badgePremium");

  return (
    <GlassCard style={styles.card}>
      {/* Avatar */}
      <Avatar
        label={getInitials({
          firstName: user.firstName,
          lastName: user.lastName,
        })}
        size={80}
        fontSize={32}
        style={[
          styles.avatar,
          {
            backgroundColor: colors.primary + "22",
            borderColor: colors.primary + "55",
          },
        ]}
        textStyle={{ color: colors.primary }}
      />

      {/* Name */}
      <Text style={[styles.name, { color: colors.textPrimary }]}>
        {user.firstName} {user.lastName}
      </Text>

      {/* Email */}
      <Text style={[styles.email, { color: colors.textSecondary }]}>
        {user.email}
      </Text>

      {/* Plan badge */}
      {isPremium !== undefined && (
        <TouchableOpacity
          onPress={onPressPlanBadge}
          disabled={!onPressPlanBadge}
          activeOpacity={0.7}
          style={[
            styles.planBadge,
            {
              backgroundColor: isPremium
                ? colors.primary + "1F"
                : colors.glassOverlay,
              borderColor: isPremium
                ? colors.primary + "55"
                : colors.borderCard,
            },
          ]}
        >
          <Text
            style={[
              styles.planBadgeText,
              { color: isPremium ? colors.primary : colors.textSecondary },
            ]}
          >
            {badgeLabel}
          </Text>
        </TouchableOpacity>
      )}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: 16,
    paddingVertical: 24,
    alignItems: "center",
  },

  avatar: {
    borderWidth: 2,
    marginBottom: 16,
  },

  name: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 4,
    letterSpacing: 0.2,
  },

  email: {
    fontSize: 14,
    fontWeight: "500",
    letterSpacing: 0.2,
  },

  planBadge: {
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },

  planBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
});
