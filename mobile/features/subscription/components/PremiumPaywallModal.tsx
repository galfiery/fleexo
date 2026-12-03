import Button from "@/components/ui/Button";
import { useTheme } from "@/features/theme/useTheme";
import {
  Check,
  FileText,
  History,
  Repeat,
  ShieldCheck,
  Sparkles,
  Tags,
  Wallet,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { PACKAGE_TYPE } from "react-native-purchases";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import { PRIVACY_POLICY_URL, TERMS_OF_USE_URL } from "@/constants/urls";
import { openExternalUrl } from "@/utils/openExpernalUrl";
import { useOfferings } from "../hooks/useOfferings";
import {
  isUserCancelledPurchase,
  usePurchasePackage,
  useRestorePurchases,
} from "../hooks/usePurchase";
import { useSubscriptionStore } from "../hooks/useSubscriptionStore";
import PurchasesService from "../services/purchases.service";
import { PlanCard } from "./PlanCard";

type Props = {
  onClose: () => void;
};

type PlanId = "monthly" | "yearly";

const BENEFIT_ICONS = [Wallet, Tags, Repeat, History, FileText] as const;
const BENEFIT_KEYS = [
  "multipleWallets",
  "unlimitedCategories",
  "recurringTransactions",
  "fullHistory",
  "pdfExports",
] as const;

// Placeholder prices shown — and the only ones a plan card can ever show —
// until the Monthly/Annual products exist in App Store Connect / Google
// Play Console / RevenueCat. The moment a real `PurchasesPackage` is
// available for a plan, its store-returned price replaces this number;
// these constants never override a real one, and tapping Subscribe with no
// real package behind the selected plan never attempts a purchase (see
// handleSubscribe) — no fake purchase is ever simulated.
const MOCK_MONTHLY_PRICE = 2.99;
const MOCK_YEARLY_PRICE = 29.99;

/**
 * Generic Premium paywall. Not tied to any specific feature — it's opened
 * by useRequirePremium() whenever a caller gates an action behind Premium.
 * Always shows both a Monthly and a Yearly plan card so the choice is
 * demonstrable end to end — with real, store-localized prices once the
 * RevenueCat offering has them, and the fixed placeholder prices above
 * until then. Benefits copy mirrors the app's actual Premium-gated
 * features (see each feature's own requirePremium() call site) so it
 * never claims something Fleexo doesn't do.
 */
export function PremiumPaywallModal({ onClose }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const isPremium = useSubscriptionStore((state) => state.isPremium);

  const { data: offerings } = useOfferings();
  const purchase = usePurchasePackage();
  const restore = useRestorePurchases();

  const packages = offerings?.current?.availablePackages ?? [];
  const monthlyPackage = packages.find(
    (pkg) => pkg.packageType === PACKAGE_TYPE.MONTHLY,
  );
  const annualPackage = packages.find(
    (pkg) => pkg.packageType === PACKAGE_TYPE.ANNUAL,
  );

  const [selectedPlan, setSelectedPlan] = useState<PlanId>("yearly");

  const formatMockPrice = (amount: number) => `€${amount.toFixed(2)}`;

  const benefits = useMemo(
    () =>
      BENEFIT_KEYS.map((key, index) => ({
        key,
        Icon: BENEFIT_ICONS[index],
        title: t(`forms.subscription.benefits.${key}.title`),
      })),
    [t],
  );

  const monthlyPriceLabel =
    monthlyPackage?.product.priceString ?? formatMockPrice(MOCK_MONTHLY_PRICE);
  const yearlyPriceLabel =
    annualPackage?.product.priceString ?? formatMockPrice(MOCK_YEARLY_PRICE);
  const yearlyPerMonthLabel =
    annualPackage?.product.pricePerMonthString ??
    formatMockPrice(MOCK_YEARLY_PRICE / 12);

  // Real store numbers when available, the fixed placeholders otherwise —
  // either way this is a real computed saving, never a hardcoded badge.
  const savingsPercent = useMemo(() => {
    const monthlyPrice = monthlyPackage?.product.price ?? MOCK_MONTHLY_PRICE;
    const yearlyPerMonth =
      annualPackage?.product.pricePerMonth ?? MOCK_YEARLY_PRICE / 12;
    if (yearlyPerMonth >= monthlyPrice) return null;
    return Math.round((1 - yearlyPerMonth / monthlyPrice) * 100);
  }, [monthlyPackage, annualPackage]);

  const selectedPriceLabel =
    selectedPlan === "yearly" ? yearlyPriceLabel : monthlyPriceLabel;
  const selectedRealPackage =
    selectedPlan === "yearly" ? annualPackage : monthlyPackage;

  const handleSubscribe = async () => {
    if (!selectedRealPackage) {
      // No real store product behind this plan yet — never simulate a
      // purchase result, just say so.
      Toast.show({
        type: "info",
        text1: t("forms.subscription.previewNotice"),
      });
      return;
    }

    try {
      await purchase.mutateAsync(selectedRealPackage);
      Toast.show({
        type: "success",
        text1: t("forms.subscription.alerts.subscribeSuccessTitle"),
        text2: t("forms.subscription.alerts.subscribeSuccessDescription"),
      });
      onClose();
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
        onClose();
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

  // Already-Premium users can land here if the paywall was already open
  // when their entitlement updated (e.g. a purchase confirmed on another
  // device while this modal was on screen) — show a confirmation instead
  // of a purchase flow that would just fail as "already owned".
  if (isPremium) {
    return (
      <View
        style={[
          styles.content,
          styles.alreadyPremiumContent,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        <View style={styles.header}>
          <View
            style={[
              styles.iconBadge,
              { backgroundColor: colors.primary + "1F" },
            ]}
          >
            <ShieldCheck size={22} color={colors.primary} />
          </View>
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {t("forms.subscription.alreadyPremium.title")}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {t("forms.subscription.alreadyPremium.message")}
            </Text>
          </View>
        </View>
        <Button
          variant="primary"
          text={t("forms.subscription.alreadyPremium.button")}
          fullWidth
          onPress={onClose}
          style={styles.ctaButton}
        />
      </View>
    );
  }

  const chargeNotice = t(
    selectedPlan === "yearly"
      ? "forms.subscription.legal.chargeNoticeYearly"
      : "forms.subscription.legal.chargeNoticeMonthly",
    { price: selectedPriceLabel },
  );

  const disclosure = t(
    Platform.OS === "ios"
      ? "forms.subscription.legal.disclosureIOS"
      : "forms.subscription.legal.disclosureAndroid",
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 20 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View
          style={[styles.iconBadge, { backgroundColor: colors.primary + "1F" }]}
        >
          <Sparkles size={22} color={colors.primary} />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {t("forms.subscription.title")}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {t("forms.subscription.subtitle")}
          </Text>
        </View>
      </View>

      <View style={styles.benefits}>
        {benefits.map(({ key, Icon, title }) => (
          <View
            key={key}
            style={[
              styles.benefitRow,
              {
                borderColor: colors.borderCard,
                backgroundColor: colors.glassBg,
              },
            ]}
          >
            <View
              style={[
                styles.benefitIcon,
                { backgroundColor: colors.primary + "1F" },
              ]}
            >
              <Icon size={15} color={colors.primary} />
            </View>
            <Text style={[styles.benefitTitle, { color: colors.textPrimary }]}>
              {title}
            </Text>
            <Check size={15} color={colors.primary} />
          </View>
        ))}
      </View>

      <View style={styles.planSelector}>
        <PlanCard
          label={t("forms.subscription.plans.monthlyTitle")}
          price={monthlyPriceLabel}
          subtext={t("forms.subscription.plans.billedMonthly")}
          selected={selectedPlan === "monthly"}
          onPress={() => setSelectedPlan("monthly")}
        />
        <PlanCard
          label={t("forms.subscription.plans.yearlyTitle")}
          price={yearlyPriceLabel}
          subtext={t("forms.subscription.plans.billedYearly")}
          perMonthEquivalent={t("forms.subscription.plans.perMonthEquivalent", {
            price: yearlyPerMonthLabel,
          })}
          badgeText={
            savingsPercent
              ? t("forms.subscription.plans.saveBadge", {
                  percent: savingsPercent,
                })
              : t("forms.subscription.plans.bestValue")
          }
          highlighted
          selected={selectedPlan === "yearly"}
          onPress={() => setSelectedPlan("yearly")}
        />
      </View>

      <Text style={[styles.chargeNotice, { color: colors.textSecondary }]}>
        {chargeNotice}
      </Text>

      <Button
        variant="primary"
        text={
          purchase.isPending
            ? t("forms.subscription.loadingCTA")
            : t("forms.subscription.cta")
        }
        fullWidth
        disabled={purchase.isPending}
        onPress={handleSubscribe}
        style={styles.ctaButton}
      />

      <Text style={[styles.guarantee, { color: colors.textMuted }]}>
        {t("forms.subscription.guarantee")}
      </Text>

      <Text style={[styles.disclosure, { color: colors.textMuted }]}>
        {disclosure}
      </Text>

      <View style={styles.legalLinks}>
        <TouchableOpacity onPress={() => openExternalUrl(TERMS_OF_USE_URL)}>
          <Text style={[styles.legalLinkText, { color: colors.primary }]}>
            {t("forms.subscription.legal.termsOfUse")}
          </Text>
        </TouchableOpacity>
        <Text style={[styles.legalLinkSeparator, { color: colors.textMuted }]}>
          •
        </Text>
        <TouchableOpacity onPress={() => openExternalUrl(PRIVACY_POLICY_URL)}>
          <Text style={[styles.legalLinkText, { color: colors.primary }]}>
            {t("forms.subscription.legal.privacyPolicy")}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        onPress={handleRestore}
        disabled={restore.isPending}
        style={styles.restoreButton}
      >
        <Text style={[styles.restoreText, { color: colors.primary }]}>
          {restore.isPending
            ? t("forms.subscription.restoring")
            : t("forms.subscription.restore")}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={onClose} style={styles.closeButton}>
        <Text style={[styles.closeText, { color: colors.textMuted }]}>
          {t("forms.subscription.close")}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 8,
    alignItems: "center",
    // Centers everything vertically when it's shorter than the screen (the
    // common case, especially now that the layout is compact). flexGrow: 1
    // makes this the ScrollView's minimum height rather than its fixed
    // height, so taller content (small device, more benefits) still falls
    // back to normal top-anchored scrolling instead of clipping or
    // fighting the scroll.
    justifyContent: "center",
  },
  alreadyPremiumContent: {
    justifyContent: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    gap: 12,
    marginBottom: 14,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    alignItems: "center",
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 12,
    textAlign: "center",
  },
  benefits: {
    width: "100%",
    gap: 7,
    marginBottom: 14,
  },
  benefitRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 7,
    paddingHorizontal: 10,
    gap: 10,
  },
  benefitIcon: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  benefitTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
  },
  planSelector: {
    flexDirection: "row",
    width: "100%",
    gap: 10,
    marginBottom: 10,
    alignItems: "stretch",
  },
  chargeNotice: {
    fontSize: 11,
    textAlign: "center",
    marginBottom: 10,
  },
  ctaButton: {
    width: "100%",
  },
  guarantee: {
    fontSize: 11,
    marginTop: 8,
    textAlign: "center",
  },
  disclosure: {
    fontSize: 10,
    lineHeight: 13,
    textAlign: "center",
    marginTop: 8,
  },
  legalLinks: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
  },
  legalLinkText: {
    fontSize: 12,
    fontWeight: "600",
  },
  legalLinkSeparator: {
    fontSize: 12,
  },
  restoreButton: {
    marginTop: 10,
    padding: 4,
  },
  restoreText: {
    fontSize: 13,
    fontWeight: "600",
  },
  closeButton: {
    marginTop: 2,
    padding: 4,
  },
  closeText: {
    fontSize: 13,
  },
});
