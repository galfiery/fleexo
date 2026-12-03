import { queryKeys } from "@/services/queryKeys";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import SubscriptionsService from "../services/subscriptions.service";

/** The backend's live mirror of the user's entitlement (`/subscriptions/me`)
 * — plan, status, billing period, price and renewal date. Shared by
 * PurchasesSync (which feeds it into useSubscriptionStore) and any screen
 * that needs to display subscription/renewal details, e.g. the profile's
 * Subscription Management screen. */
export function useSubscriptionStatusQuery() {
  const userId = useAuthStore((state) => state.user?.id ?? null);

  return useQuery({
    queryKey: queryKeys.subscriptionStatus.byUser(userId),
    queryFn: () => SubscriptionsService.getMine(),
    enabled: !!userId,
  });
}
