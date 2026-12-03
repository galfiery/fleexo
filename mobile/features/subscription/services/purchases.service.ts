import Constants, { ExecutionEnvironment } from "expo-constants";
import { Linking, Platform } from "react-native";
import Purchases, {
  CustomerInfo,
  CustomerInfoUpdateListener,
  LOG_LEVEL,
  PurchasesOfferings,
  PurchasesPackage,
} from "react-native-purchases";

/** RevenueCat entitlement identifier that unlocks Premium. Configure an
 * entitlement with this identifier in the RevenueCat dashboard and attach
 * both the monthly and annual products to it. */
export const PREMIUM_ENTITLEMENT_ID = "premium";

const IOS_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY ?? "";
const ANDROID_API_KEY =
  process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY ?? "";

/** Key prefixes react-native-purchases' browser SDK (used automatically
 * whenever there's no native store — Expo Go, or a plain web build) will
 * accept: RevenueCat's Web Billing / Test Store keys. A real App Store
 * (`appl_`) or Play Store (`goog_`) key handed to that browser SDK makes
 * `Purchases.configure()` throw synchronously ("Invalid API key...")
 * instead of the graceful no-op every other unconfigured case gets here. */
const WEB_COMPATIBLE_KEY_PREFIXES = ["test_", "rcb_"];

/**
 * Thin wrapper around the RevenueCat SDK. Every method is a no-op (and
 * resolves harmlessly) when no API key is configured for the current
 * platform, so the app runs safely without RevenueCat set up — mirrors how
 * AnalyticsService falls back to a NoopAdapter when POSTHOG_API_KEY is
 * empty. This is the only file that should import "react-native-purchases"
 * directly; everything else goes through here.
 */
class PurchasesService {
  private configured = false;

  /** Whether a RevenueCat API key is configured for the current platform —
   * and usable in the current runtime. A real store key only works from a
   * native (dev/production) build; running it via `npx expo start` in Expo
   * Go or in a browser has no native store access, so it's treated as
   * disabled there unless the configured key is itself a web-compatible one
   * (see WEB_COMPATIBLE_KEY_PREFIXES) — otherwise RevenueCat would throw
   * "Invalid API key" the moment configure() runs. */
  get isEnabled(): boolean {
    const apiKey = Platform.OS === "ios" ? IOS_API_KEY : ANDROID_API_KEY;
    if (!apiKey) return false;

    const runsWithoutNativeStore =
      Platform.OS === "web" ||
      Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
    if (!runsWithoutNativeStore) return true;

    return WEB_COMPATIBLE_KEY_PREFIXES.some((prefix) =>
      apiKey.startsWith(prefix),
    );
  }

  configure(): void {
    if (!this.isEnabled || this.configured) return;

    const apiKey = Platform.OS === "ios" ? IOS_API_KEY : ANDROID_API_KEY;

    if (__DEV__) {
      Purchases.setLogLevel(LOG_LEVEL.WARN);
    }

    Purchases.configure({ apiKey });
    this.configured = true;
  }

  addCustomerInfoUpdateListener(listener: CustomerInfoUpdateListener): void {
    if (!this.isEnabled) return;
    Purchases.addCustomerInfoUpdateListener(listener);
  }

  removeCustomerInfoUpdateListener(listener: CustomerInfoUpdateListener): void {
    if (!this.isEnabled) return;
    Purchases.removeCustomerInfoUpdateListener(listener);
  }

  /** Associates the RevenueCat anonymous user with our own user id, so
   * `app_user_id` in webhook events matches `users.id` on the backend. */
  async logIn(appUserId: string): Promise<CustomerInfo | null> {
    if (!this.isEnabled) return null;
    this.configure();

    const { customerInfo } = await Purchases.logIn(appUserId);
    return customerInfo;
  }

  async logOut(): Promise<void> {
    if (!this.isEnabled || !this.configured) return;

    try {
      await Purchases.logOut();
    } catch {
      // Already logged out / anonymous — nothing to do.
    }
  }

  async getCustomerInfo(): Promise<CustomerInfo | null> {
    if (!this.isEnabled) return null;
    return Purchases.getCustomerInfo();
  }

  async getOfferings(): Promise<PurchasesOfferings | null> {
    if (!this.isEnabled) return null;
    return Purchases.getOfferings();
  }

  async purchasePackage(pkg: PurchasesPackage): Promise<CustomerInfo> {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return customerInfo;
  }

  async restorePurchases(): Promise<CustomerInfo | null> {
    if (!this.isEnabled) return null;
    return Purchases.restorePurchases();
  }

  isPremium(info: CustomerInfo | null): boolean {
    return !!info?.entitlements.active[PREMIUM_ENTITLEMENT_ID];
  }

  /** Opens the platform's native subscription management UI. iOS gets the
   * App Store's own management sheet via the SDK; Android has no SDK
   * equivalent, so this opens the Google Play subscriptions page instead —
   * not deep-linked to this specific subscription, since that requires the
   * app's package name, which isn't tracked anywhere in the app today. */
  async showManageSubscriptions(): Promise<void> {
    if (Platform.OS === "ios") {
      if (!this.isEnabled) return;
      await Purchases.showManageSubscriptions();
      return;
    }

    await Linking.openURL(
      "https://play.google.com/store/account/subscriptions",
    );
  }
}

export default new PurchasesService();
