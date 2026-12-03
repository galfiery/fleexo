import { useAppModal } from "@/components/modals/context/AppModalContext";
import { router, useFocusEffect } from "expo-router";
import {
  CreditCard,
  HelpCircle,
  Lightbulb,
  LogOut,
  Settings,
  Trash,
  User,
} from "lucide-react-native";
import React, { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

import ScreenBackground from "@/components/ui/ScreenBackground";
import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { useLogout } from "@/features/auth/hooks/useLogout";
import { StatisticsFormat } from "@/features/expenses/dto/expense-overview.dto";
import { BillingPeriod } from "@/features/subscription/dto/subscription.dto";
import { useSubscriptionStatusQuery } from "@/features/subscription/hooks/useSubscriptionStatusQuery";
import { useSubscriptionStore } from "@/features/subscription/hooks/useSubscriptionStore";

import Button from "@/components/ui/Button";
import { useDeleteAccount } from "@/features/auth/hooks/useDeleteAccount";
import { useExpensesOverview } from "@/features/expenses-overview/hooks/useExpensesOverview";
import { FeedbackCard } from "@/features/feedback/components/FeedbackCard";
import { useGroups } from "@/features/groups/hooks/useGroups";
import Header from "@/features/layout/components/Header";
import MenuSection from "@/features/profile/components/MenuSection";
import ProfileHeader from "@/features/profile/components/ProfileHeader";
import StatsCard, {
  StatsCardSkeleton,
} from "@/features/profile/components/StatsCard";
import { useTheme } from "@/features/theme/useTheme";
import { useWallet } from "@/features/wallets/hooks/useWallet";
import { confirmDelete } from "@/utils/confirmDelete";
import Constants from "expo-constants";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { logout } = useLogout();
  const { deleteAccount } = useDeleteAccount();
  const loggedUser = useAuthStore((state) => state.user);
  // The overview query only starts once the wallet is known, so its own
  // loading flag doesn't cover the wait for the wallets.
  const { isLoading: loadingWallets } = useWallet();
  const { overview, loadingOverview, setFormat } = useExpensesOverview();
  const { groups, loading: loadingGroups } = useGroups();
  const loadingStats = loadingWallets || loadingOverview || loadingGroups;
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { open } = useAppModal();
  const isPremium = useSubscriptionStore((state) => state.isPremium);
  const { data: subscriptionStatus } = useSubscriptionStatusQuery();
  const billingPeriod = subscriptionStatus?.subscription?.billingPeriod ?? null;

  useFocusEffect(
    useCallback(() => {
      setFormat(StatisticsFormat.MONTH);
    }, [setFormat]),
  );

  const handleFeedbackPress = useCallback(() => {
    // Shows the confirmation message briefly, then closes itself — see
    // FeedbackCard's onSubmitted handling.
    open(
      (closeModal: () => void) => <FeedbackCard onSubmitted={closeModal} />,
      { title: t("forms.feedback.title") },
    );
  }, [open, t]);

  const handleDeleteAccount = () => {
    confirmDelete({
      title: t("pages.profile.deleteAccount.alert.title"),
      message: t("pages.profile.deleteAccount.alert.message"),
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      onConfirm: deleteAccount,
    });
  };

  const subscriptionValueLabel = !isPremium
    ? t("pages.profile.subscription.badgeFree")
    : billingPeriod === BillingPeriod.YEARLY
      ? t("forms.subscription.plans.yearlyTitle")
      : billingPeriod === BillingPeriod.MONTHLY
        ? t("forms.subscription.plans.monthlyTitle")
        : t("forms.subscription.badge");

  const menuSections = [
    {
      title: t("pages.profile.sections.account"),
      items: [
        {
          icon: User,
          label: t("pages.profile.menu.personalInfo"),
          onPress: () => router.push("/profile/personal-info"),
        },
      ],
    },
    {
      title: t("pages.profile.sections.subscription"),
      items: [
        {
          icon: CreditCard,
          label: t("pages.profile.menu.subscription"),
          value: subscriptionValueLabel,
          onPress: () => router.push("/profile/subscription"),
        },
      ],
    },
    {
      title: t("pages.profile.sections.settings"),
      items: [
        {
          icon: Settings,
          label: t("pages.profile.menu.preferences"),
          onPress: () => router.push("/profile/preferences"),
        },
      ],
    },
    {
      title: t("pages.profile.sections.support"),
      items: [
        {
          icon: HelpCircle,
          label: t("pages.profile.menu.help"),
          onPress: () => router.push("/profile/help"),
        },
        {
          icon: Settings,
          label: t("pages.profile.menu.about"),
          value: `v${Constants.expoConfig?.version || "1.0.0"}`,
          onPress: () => router.push("/profile/about"),
        },
        {
          icon: Lightbulb,
          label: t("pages.profile.menu.feedback"),
          onPress: handleFeedbackPress,
        },
      ],
    },
  ];

  return (
    <View
      style={[
        styles.container,
        {
          paddingBottom: insets.bottom + 60,
          backgroundColor: colors.containerBg,
        },
      ]}
    >
      <ScreenBackground />

      <Header title={t("pages.profile.title")} showNotifications={false} />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.sectionContainer}>
          {loggedUser && (
            <ProfileHeader
              user={loggedUser}
              isPremium={isPremium}
              billingPeriod={billingPeriod}
              onPressPlanBadge={() => router.push("/profile/subscription")}
            />
          )}
        </View>

        {(loadingStats || overview) && (
          <View style={styles.sectionContainer}>
            {loadingStats || !overview ? (
              <StatsCardSkeleton />
            ) : (
              <StatsCard
                stats={overview}
                currency={loggedUser?.currency?.symbol ?? "€"}
                groups={groups}
              />
            )}
          </View>
        )}

        <View style={styles.sectionContainer}>
          {menuSections.map((section, idx) => (
            <MenuSection
              key={idx}
              title={section.title}
              items={section.items}
            />
          ))}
        </View>

        <View style={styles.actionsSection}>
          <Button
            variant="danger"
            icon={<LogOut size={20} color="#ef4444" />}
            text={t("pages.profile.menu.logout")}
            onPress={logout}
            fullWidth
          />
          <Button
            variant="danger"
            isDanger={true}
            icon={<Trash size={20} color="#dc2626" />}
            text={t("pages.profile.menu.deleteAccount")}
            onPress={handleDeleteAccount}
            fullWidth
          />
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#EEE8F8",
  },
  scrollView: {
    flex: 1,
    paddingTop: 16,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  sectionContainer: {
    marginHorizontal: 15,
    marginVertical: 10,
  },
  actionsSection: {
    marginTop: 8,
    marginHorizontal: 20,
    gap: 12,
  },
  bottomSpacer: {
    height: 24,
  },
});
