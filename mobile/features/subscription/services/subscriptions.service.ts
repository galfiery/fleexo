import { api } from "@/services/api";
import { SubscriptionStatusResponse } from "../dto/subscription.dto";

/**
 * Talks to the backend's mirror of the RevenueCat entitlement (kept in
 * sync by the RevenueCat webhook). PurchasesService talks to RevenueCat
 * directly for the on-device purchase flow and instant local checks —
 * this is the cross-check used to refresh `useAuthStore`'s user.plan
 * after a purchase or on app start.
 */
class SubscriptionsService {
  async getMine(): Promise<SubscriptionStatusResponse> {
    const { data } =
      await api.get<SubscriptionStatusResponse>("/subscriptions/me");
    return data;
  }

  /**
   * Asks the backend to re-verify this user's entitlement directly against
   * RevenueCat and self-heal its local mirror if it was out of sync (e.g. a
   * missed webhook). Called by PurchasesSync when the on-device RevenueCat
   * SDK reports Premium is active but `/subscriptions/me` still says
   * Standard — that mismatch is exactly what otherwise lets the app show
   * Premium while the backend keeps rejecting Premium-gated requests.
   */
  async reconcile(): Promise<SubscriptionStatusResponse> {
    const { data } = await api.post<SubscriptionStatusResponse>(
      "/subscriptions/reconcile",
    );
    return data;
  }
}

export default new SubscriptionsService();
