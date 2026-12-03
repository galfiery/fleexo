import Button from "@/components/ui/Button";
import GlassCard from "@/components/ui/GlassCard";
import {
  BillingPeriod,
  SubscriptionStatus,
} from "@/features/subscription/dto/subscription.dto";
import { PlanCard } from "@/features/subscription/components/PlanCard";
import { useOfferings } from "@/features/subscription/hooks/useOfferings";
import {
  isUserCancelledPurchase,
  usePurchasePackage,
  useRestorePurchases,
} from "@/features/subscription/hooks/usePurchase";
import { usePaywallStore } from "@/features/subscription/hooks/usePaywallStore";
import { useSubscriptionStatusQuery } from "@/features/subscription/hooks/useSubscriptionStatusQuery";
import { useSubscriptionStore } from "@/features/subscription/hooks/useSubscriptionStore";
import PurchasesService from "@/features/subscription/services/purchases.service";
import { useTheme } from "@/features/theme/useTheme";
import dayjs from "dayjs";
import {
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react-native";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { PACKAGE_TYPE, PurchasesPackage } from "react-native-purchases";
import ProfileScreenLayout from "../components/ProfileScreenLayout";

function formatPrice(
  price: number | null,
  currency: string | null,
): string | null {
  if (price == null || !currency) return null;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).format(price);
  } catch {
    return `${price.toFixed(2)} ${currency}`;
  }
}

export default function SubscriptionManagementScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const isPremium = useSubscriptionStore((state) => state.isPremium);
  const openPaywall = usePaywallStore((state) => state.open);
  const {
    data: subscriptionStatus,
    isLoading: isLoadingStatus,
    refetch,
  } = useSubscriptionStatusQuery();
  const { data: offerings } = useOfferings();
  const purchase = usePurchasePackage();
  const restore = useRestorePurchases();

  const subscription = subscriptionStatus?.subscription ?? null;
  const packages = offerings?.current?.availablePackages ?? [];
  const monthlyPackage = packages.find(
    (pkg) => pkg.packageType === PACKAGE_TYPE.MONTHLY,
  );
  const annualPackage = packages.find(
    (pkg) => pkg.packageType === PACKAGE_TYPE.ANNUAL,
  );
  const canSwitchPlan =
    PurchasesService.isEnabled && !!monthlyPackage && !!annualPackage;

  const [selectedPackage, setSelectedPackage] =
    useState<PurchasesPackage | null>(null);

  const isAutoRenewing = subscription?.status === SubscriptionStatus.ACTIVE;
  const renewalDateLabel = subscription?.currentPeriodEnd
    ? dayjs(subscription.currentPeriodEnd).format("DD/MM/YYYY")
    : null;

  const currentPlanPackage =
    subscription?.billingPeriod === BillingPeriod.YEARLY
      ? annualPackage
      : subscription?.billingPeriod === BillingPeriod.MONTHLY
        ? monthlyPackage
        : undefined;
  const priceLabel =
    formatPrice(subscription?.price ?? null, subscription?.currency ?? null) ??
    currentPlanPackage?.product.priceString ??
    null;

  const handleSelectPlan = (pkg: PurchasesPackage) => {
    // Tapping the plan you're already on is a no-op — there's nothing to switch to.
    if (pkg.identifier === currentPlanPackage?.identifier) return;
    setSelectedPackage(pkg);
  };

  const handleSwitchPlan = async () => {
    if (!selectedPackage) return;
    try {
      await purchase.mutateAsync(selectedPackage);
      Toast.show({
        type: "success",
        text1: t("pages.profile.subscription.switchSuccessTitle"),
        text2: t("pages.profile.subscription.switchSuccessDescription"),
      });
      setSelectedPackage(null);
      refetch();
    } catch (error) {
      if (isUserCancelledPurchase(error)) return;
      Toast.show({
        type: "error",
        text1: t("common.error"),
        text2: t("forms.subscription.error"),
      });
    }
  };

  const handleRestore = async () => {
    try {
      const customerInfo = await restore.mutateAsync();
      if (customerInfo && PurchasesService.isPremium(customerInfo)) {
        Toast.show({
          type: "success",
          text1: t("forms.subscription.restoreSuccess"),
        });
        refetch();
      } else {
        Toast.show({
          type: "info",
          text1: t("forms.subscription.restoreEmpty"),
        });
      }
    } catch {
      Toast.show({
        type: "error",
        text1: t("common.error"),
        text2: t("forms.subscription.error"),
      });
    }
  };

  return (
    <ProfileScreenLayout
      title={t("pages.profile.subscription.title")}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: insets.bottom + 32 },
      ]}
    >
      <View style={styles.sectionContainer}>
        <GlassCard style={styles.card}>
          <View style={styles.statusHeader}>
            <View
              style={[
                styles.statusIcon,
                { backgroundColor: colors.primary + "1F" },
              ]}
            >
              {isPremium ? (
                <ShieldCheck size={22} color={colors.primary} />
              ) : (
                <Sparkles size={22} color={colors.primary} />
              )}
            </View>
            <Text style={[styles.statusTitle, { color: colors.textPrimary }]}>
              {isPremium
                ? subscription?.billingPeriod === BillingPeriod.YEARLY
                  ? t("pages.profile.subscription.planYearly")
                  : subscription?.billingPeriod === BillingPeriod.MONTHLY
                    ? t("pages.profile.subscription.planMonthly")
                    : t("forms.subscription.badge")
                : t("pages.profile.subscription.freeTitle")}
            </Text>
          </View>

          {!isPremium ? (
            <>
              <Text
                style={[
                  styles.statusDescription,
                  { color: colors.textSecondary },
                ]}
              >
                {t("pages.profile.subscription.freeDescription")}
              </Text>
              <Button
                variant="primary"
                icon={<Sparkles size={18} color="#ffffff" />}
                text={t("pages.profile.subscription.upgradeButton")}
                fullWidth
                onPress={openPaywall}
                style={styles.upgradeButton}
              />
            </>
          ) : isLoadingStatus && !subscription ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : !subscription ? (
            <Text
              style={[
                styles.statusDescription,
                { color: colors.textSecondary },
              ]}
            >
              {t("pages.profile.subscription.syncing")}
            </Text>
          ) : (
            <>
              {renewalDateLabel && (
                <Text
                  style={[
                    styles.statusDescription,
                    { color: colors.textSecondary },
                  ]}
                >
                  {t(
                    isAutoRenewing
                      ? "pages.profile.subscription.renewsOn"
                      : "pages.profile.subscription.expiresOn",
                    { date: renewalDateLabel },
                  )}
                </Text>
              )}
              <Text
                style={[
                  styles.autoRenewText,
                  { color: isAutoRenewing ? colors.textMuted : "#ef4444" },
                ]}
              >
                {t(
                  isAutoRenewing
                    ? "pages.profile.subscription.autoRenewOn"
                    : "pages.profile.subscription.autoRenewOff",
                )}
              </Text>
              {priceLabel && (
                <View style={styles.priceRow}>
                  <Text
                    style={[styles.priceLabel, { color: colors.textSecondary }]}
                  >
                    {t("pages.profile.subscription.priceLabel")}
                  </Text>
                  <Text
                    style={[styles.priceValue, { color: colors.textPrimary }]}
                  >
                    {priceLabel}
                  </Text>
                </View>
              )}
            </>
          )}
        </GlassCard>
      </View>

      {isPremium && canSwitchPlan && (
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            {t("pages.profile.subscription.changePlanTitle")}
          </Text>

          <View style={styles.planSelector}>
            {monthlyPackage && (
              <PlanCard
                label={t("forms.subscription.plans.monthlyTitle")}
                price={monthlyPackage.product.priceString}
                subtext={t("forms.subscription.plans.billedMonthly")}
                selected={
                  selectedPackage
                    ? selectedPackage.identifier === monthlyPackage.identifier
                    : currentPlanPackage?.identifier ===
                      monthlyPackage.identifier
                }
                disabled={
                  currentPlanPackage?.identifier === monthlyPackage.identifier
                }
                onPress={() => handleSelectPlan(monthlyPackage)}
              />
            )}
            {annualPackage && (
              <PlanCard
                label={t("forms.subscription.plans.yearlyTitle")}
                price={annualPackage.product.priceString}
                subtext={t("forms.subscription.plans.billedYearly")}
                perMonthEquivalent={
                  annualPackage.product.pricePerMonthString
                    ? t("forms.subscription.plans.perMonthEquivalent", {
                        price: annualPackage.product.pricePerMonthString,
                      })
                    : undefined
                }
                selected={
                  selectedPackage
                    ? selectedPackage.identifier === annualPackage.identifier
                    : currentPlanPackage?.identifier ===
                      annualPackage.identifier
                }
                disabled={
                  currentPlanPackage?.identifier === annualPackage.identifier
                }
                onPress={() => handleSelectPlan(annualPackage)}
              />
            )}
          </View>

          {selectedPackage &&
            selectedPackage.identifier !== currentPlanPackage?.identifier && (
              <Button
                variant="primary"
                text={
                  purchase.isPending
                    ? t("pages.profile.subscription.switching")
                    : t("pages.profile.subscription.switchButton")
                }
                fullWidth
                disabled={purchase.isPending}
                onPress={handleSwitchPlan}
                style={styles.switchButton}
              />
            )}
        </View>
      )}

      {isPremium && PurchasesService.isEnabled && (
        <View style={styles.sectionContainer}>
          <TouchableOpacity
            style={[
              styles.linkRow,
              {
                borderColor: colors.borderCard,
                backgroundColor: colors.glassBg,
              },
            ]}
            onPress={() => PurchasesService.showManageSubscriptions()}
            activeOpacity={0.7}
          >
            <ExternalLink size={18} color={colors.primary} />
            <Text style={[styles.linkRowText, { color: colors.primary }]}>
              {t(
                Platform.OS === "ios"
                  ? "pages.profile.subscription.manageInAppStore"
                  : "pages.profile.subscription.manageInGooglePlay",
              )}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.sectionContainer}>
        <TouchableOpacity
          style={[
            styles.linkRow,
            { borderColor: colors.borderCard, backgroundColor: colors.glassBg },
          ]}
          onPress={handleRestore}
          disabled={restore.isPending}
          activeOpacity={0.7}
        >
          <RefreshCw size={18} color={colors.primaryMuted} />
          <Text style={[styles.linkRowText, { color: colors.primaryMuted }]}>
            {restore.isPending
              ? t("forms.subscription.restoring")
              : t("forms.subscription.restore")}
          </Text>
        </TouchableOpacity>
      </View>
    </ProfileScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 8,
  },
  sectionContainer: {
    marginHorizontal: 20,
    marginVertical: 10,
  },
  card: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  statusHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  statusIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  statusTitle: {
    fontSize: 17,
    fontWeight: "700",
    flex: 1,
  },
  statusDescription: {
    fontSize: 13,
    lineHeight: 19,
  },
  autoRenewText: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 4,
  },
  loader: {
    marginVertical: 8,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(139, 92, 246, 0.2)",
  },
  priceLabel: {
    fontSize: 13,
    fontWeight: "500",
  },
  priceValue: {
    fontSize: 15,
    fontWeight: "700",
  },
  upgradeButton: {
    marginTop: 14,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  planSelector: {
    flexDirection: "row",
    gap: 10,
    alignItems: "stretch",
  },
  switchButton: {
    marginTop: 14,
  },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  linkRowText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
