import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CustomerInfo } from "react-native-purchases";

import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { SubscriptionPlan } from "../dto/subscription.dto";
import PurchasesService from "../services/purchases.service";
import SubscriptionsService from "../services/subscriptions.service";
import { useSubscriptionStatusQuery } from "../hooks/useSubscriptionStatusQuery";
import { useSubscriptionStore } from "../hooks/useSubscriptionStore";

/**
 * Renderless: keeps RevenueCat's identity and useSubscriptionStore in sync
 * with the logged-in user, for the whole app's lifetime. Mounted once in
 * app/_layout.tsx, next to AppUpdateChecker.
 *
 * - Fetches `/subscriptions/me` (the backend's live mirror of the
 *   entitlement — kept in sync by the RevenueCat webhook, but also covers
 *   operator-granted comp subscriptions that never touch RevenueCat) as
 *   soon as a user is available, and feeds it into the store as
 *   `backendPremium`. This is what keeps Premium gating correct even if
 *   RevenueCat isn't configured on this build/platform, or if the user was
 *   granted access directly on the backend.
 * - Configures the RevenueCat SDK (no-ops if no API key is set for this
 *   platform) and calls Purchases.logIn(user.id) / logOut() to keep its
 *   app_user_id aligned with our users.id — the backend webhook relies on
 *   that match to know which user an event belongs to.
 * - Subscribes to RevenueCat's customerInfo updates so entitlement changes
 *   (renewals, expirations, purchases made on another device) feed
 *   `revenueCatPremium` in near real time.
 *
 * `backendPremium` is the store's sole source of truth for `isPremium` —
 * it's what the backend's own Premium-gated endpoints (categories,
 * wallets, ...) actually enforce, so the UI must not claim Premium the
 * backend doesn't also believe in. `revenueCatPremium` on its own never
 * grants Premium; it only (a) opens a brief optimistic grace window when
 * set from an explicit purchase/restore (see usePurchase.ts), so a buyer
 * isn't blocked waiting on the webhook, and (b) drives the reconcile
 * effect below, which asks the backend to check directly against
 * RevenueCat and self-heal its mirror (`subscriptions` row) when the two
 * disagree — e.g. a webhook that was never delivered, or never inserted
 * because of a schema mismatch. A passive RevenueCat signal that the
 * backend can't corroborate (stale/mismatched on-device entitlement,
 * sandbox receipt reuse, a shared Apple ID) times out on its own rather
 * than leaving the user reading as Premium indefinitely with no backend
 * row behind it.
 */
export function PurchasesSync() {
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const setBackendPremium = useSubscriptionStore(
    (state) => state.setBackendPremium,
  );
  const setRevenueCatPremium = useSubscriptionStore(
    (state) => state.setRevenueCatPremium,
  );
  const revenueCatPremium = useSubscriptionStore(
    (state) => state.revenueCatPremium,
  );
  const reset = useSubscriptionStore((state) => state.reset);
  const syncedUserId = useRef<string | null>(null);
  const queryClient = useQueryClient();

  const { data: subscriptionStatus } = useSubscriptionStatusQuery();

  useEffect(() => {
    if (!userId) {
      reset();
      return;
    }
    if (subscriptionStatus) {
      setBackendPremium(subscriptionStatus.plan === SubscriptionPlan.PREMIUM);
    }
  }, [userId, subscriptionStatus, setBackendPremium, reset]);

  useEffect(() => {
    // Nothing to reconcile: no user, RevenueCat itself doesn't think we're
    // Premium, the initial /subscriptions/me fetch hasn't landed yet, or
    // the backend already agrees.
    if (!userId || !revenueCatPremium) return;
    if (
      !subscriptionStatus ||
      subscriptionStatus.plan === SubscriptionPlan.PREMIUM
    )
      return;

    let cancelled = false;
    SubscriptionsService.reconcile()
      .then((status) => {
        if (cancelled) return;
        setBackendPremium(status.plan === SubscriptionPlan.PREMIUM);
        queryClient.setQueryData(["subscription-status", userId], status);
      })
      .catch((error) => {
        // Best-effort — backendPremium just stays whatever it was; this
        // will retry next time this effect's deps change (e.g. next app
        // launch, or the next customerInfo update).
        console.warn("PurchasesSync: RevenueCat reconciliation failed", error);
      });

    return () => {
      cancelled = true;
    };
  }, [
    userId,
    revenueCatPremium,
    subscriptionStatus,
    setBackendPremium,
    queryClient,
  ]);

  useEffect(() => {
    if (!PurchasesService.isEnabled) return;

    PurchasesService.configure();

    const listener = (info: CustomerInfo) => {
      setRevenueCatPremium(PurchasesService.isPremium(info));
    };

    PurchasesService.addCustomerInfoUpdateListener(listener);
    return () => PurchasesService.removeCustomerInfoUpdateListener(listener);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!PurchasesService.isEnabled) return;

    if (userId && syncedUserId.current !== userId) {
      syncedUserId.current = userId;
      PurchasesService.logIn(userId)
        .then((info) => setRevenueCatPremium(PurchasesService.isPremium(info)))
        .catch((error) => {
          // Don't let a transient RevenueCat/network hiccup at login surface
          // as an unhandled rejection or block the app — backendPremium
          // (from /subscriptions/me) still covers Premium gating even if
          // this specific sync fails; it'll retry next time userId changes
          // (e.g. next app launch, since syncedUserId resets on logout).
          console.warn("PurchasesSync: RevenueCat logIn failed", error);
          syncedUserId.current = null;
        });
      return;
    }

    if (!userId && syncedUserId.current) {
      syncedUserId.current = null;
      PurchasesService.logOut();
    }
  }, [userId, setRevenueCatPremium]);

  return null;
}
