import { queryKeys } from "@/services/queryKeys";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PurchasesPackage } from "react-native-purchases";
import PurchasesService from "../services/purchases.service";
import { useSubscriptionStore } from "./useSubscriptionStore";

/** A cancelled system purchase sheet isn't an error — never surface it. */
export function isUserCancelledPurchase(error: unknown): boolean {
  return (
    !!error &&
    typeof error === "object" &&
    (error as { userCancelled?: boolean }).userCancelled === true
  );
}

/**
 * The backend's `subscriptions` row (billing period, renewal date, price —
 * everything `/subscriptions/me` returns beyond the plain isPremium flag)
 * is only updated once RevenueCat's webhook lands, which trails a couple of
 * seconds behind the on-device purchase/restore result. Re-invalidating
 * once immediately and once a few seconds later — rather than waiting on
 * the query's normal 5-minute staleTime — is what keeps the Subscription
 * Management screen and the profile's plan badge from showing stale data
 * until the app happens to be restarted.
 */
function refreshSubscriptionStatus(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  queryClient.invalidateQueries({ queryKey: queryKeys.subscriptionStatus.all });
  setTimeout(() => {
    queryClient.invalidateQueries({
      queryKey: queryKeys.subscriptionStatus.all,
    });
  }, 4000);
}

export function usePurchasePackage() {
  const queryClient = useQueryClient();
  const setRevenueCatPremium = useSubscriptionStore(
    (state) => state.setRevenueCatPremium,
  );

  return useMutation({
    mutationFn: (pkg: PurchasesPackage) =>
      PurchasesService.purchasePackage(pkg),
    onSuccess: (customerInfo) => {
      // Flips gating (useRequirePremium) immediately via the store's
      // optimistic grace window — before the slower backend refresh below,
      // and before the webhook/reconcile has necessarily landed. `true`
      // here is what starts that window; it's short-lived and superseded
      // as soon as `backendPremium` itself confirms.
      setRevenueCatPremium(PurchasesService.isPremium(customerInfo), true);
      refreshSubscriptionStatus(queryClient);
    },
  });
}

export function useRestorePurchases() {
  const queryClient = useQueryClient();
  const setRevenueCatPremium = useSubscriptionStore(
    (state) => state.setRevenueCatPremium,
  );

  return useMutation({
    mutationFn: () => PurchasesService.restorePurchases(),
    onSuccess: (customerInfo) => {
      if (customerInfo) {
        setRevenueCatPremium(PurchasesService.isPremium(customerInfo), true);
        refreshSubscriptionStatus(queryClient);
      }
    },
  });
}
