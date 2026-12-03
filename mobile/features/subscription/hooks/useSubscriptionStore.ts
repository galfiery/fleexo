import { create } from "zustand";
import { SubscriptionPlan } from "../dto/subscription.dto";

/** How long a RevenueCat-only signal is allowed to grant Premium in the UI
 * before it must be corroborated by the backend. Generous enough to cover a
 * webhook + reconcile round trip, short enough that a stale/mismatched
 * on-device entitlement (sandbox receipt reuse, a shared Apple ID, a stale
 * cached CustomerInfo) can't leave a user reading as Premium indefinitely
 * with no `subscriptions` row behind it. */
const PENDING_GRACE_MS = 30_000;

interface SubscriptionState {
  plan: SubscriptionPlan;
  /** The single value every gate/UI should read. True only when the
   * backend confirms it, or briefly after a purchase/restore while the
   * backend catches up (see `revenueCatPremiumSince`). Never true from a
   * passive RevenueCat signal (e.g. a background customerInfo refresh) that
   * the backend hasn't corroborated — that case only triggers a
   * reconciliation attempt, it never grants Premium on its own. */
  isPremium: boolean;
  /** True once we've received at least one entitlement check (from
   * RevenueCat or the backend), so callers can distinguish "not premium"
   * from "haven't checked yet". */
  isReady: boolean;

  /** Backend's mirror of the entitlement (the `subscriptions` table — kept
   * in sync by the RevenueCat webhook, but a row can also be created
   * directly, e.g. an operator-granted comp subscription that never goes
   * through RevenueCat at all). This is the sole source of truth: the
   * backend is what actually enforces Premium-gated endpoints, so the UI
   * must not claim Premium the backend doesn't also believe in. */
  backendPremium: boolean;
  /** RevenueCat SDK's live view of this device's purchaser. Never trusted
   * on its own to flip `isPremium` — it only (a) grants a short optimistic
   * grace window right after an explicit purchase/restore, so the buyer
   * isn't blocked waiting on the webhook, and (b) asks PurchasesSync to
   * reconcile the backend against RevenueCat directly. */
  revenueCatPremium: boolean;
  /** Timestamp (ms) of the most recent `setRevenueCatPremium(true)` call
   * that followed an explicit purchase/restore action. Null outside the
   * grace window or when the backend already agrees. */
  revenueCatPremiumSince: number | null;

  setBackendPremium: (isPremiumEntitlementActive: boolean) => void;
  /** `optimistic: true` (only from usePurchase's onSuccess handlers) opens
   * the grace window; a passive customerInfo update (e.g. on app resume)
   * should omit it — it still triggers reconciliation but must not, by
   * itself, make `isPremium` true for a user with no backend row. */
  setRevenueCatPremium: (
    isPremiumEntitlementActive: boolean,
    optimistic?: boolean,
  ) => void;
  reset: () => void;
}

function derive(
  backendPremium: boolean,
  revenueCatPremiumSince: number | null,
): Pick<SubscriptionState, "isPremium" | "plan"> {
  const withinGrace =
    revenueCatPremiumSince !== null &&
    Date.now() - revenueCatPremiumSince < PENDING_GRACE_MS;
  const isPremium = backendPremium || withinGrace;
  return {
    isPremium,
    plan: isPremium ? SubscriptionPlan.PREMIUM : SubscriptionPlan.STANDARD,
  };
}

/**
 * Lightweight, app-wide mirror of the user's Premium entitlement — kept in
 * sync by PurchasesSync. The backend (`backendPremium`, from
 * `/subscriptions/me`) is the sole source of truth, matching what
 * Premium-gated backend endpoints actually enforce. RevenueCat
 * (`revenueCatPremium`) is only ever used to (a) trigger a backend
 * reconcile and (b) grant a brief, explicitly-flagged optimistic window
 * right after a purchase/restore — it can no longer permanently grant
 * Premium in the UI on its own, which is what previously let a user with no
 * `subscriptions` row keep reading as Premium from a stale or mismatched
 * on-device RevenueCat entitlement. This is the single source every
 * gate/UI should read `isPremium`/`plan` from; nothing outside
 * features/subscription should talk to PurchasesService, the RevenueCat
 * SDK, or the subscriptions backend directly.
 */
/** Ref to the pending expiry timer, module-scoped since the store itself is
 * a singleton. Lets the grace window expire (and force a re-derive) on its
 * own even if nothing else touches the store in the meantime, rather than
 * only re-evaluating lazily the next time some other event happens to call
 * setBackendPremium/setRevenueCatPremium. */
let optimisticExpiryTimer: ReturnType<typeof setTimeout> | null = null;

export const useSubscriptionStore = create<SubscriptionState>((set, get) => ({
  plan: SubscriptionPlan.STANDARD,
  isPremium: false,
  isReady: false,
  backendPremium: false,
  revenueCatPremium: false,
  revenueCatPremiumSince: null,

  setBackendPremium: (isPremiumEntitlementActive) =>
    set((state) => {
      // Once the backend itself confirms Premium the grace window is
      // redundant — drop it. But if the backend says not-yet (e.g. the
      // webhook just hasn't landed), leave the window alone: clearing it
      // here would wipe out the purchase's optimistic grant on the very
      // next backend poll (a few seconds later), defeating the point of
      // it. It still expires on its own via the timer below.
      const revenueCatPremiumSince = isPremiumEntitlementActive
        ? null
        : state.revenueCatPremiumSince;
      return {
        backendPremium: isPremiumEntitlementActive,
        isReady: true,
        revenueCatPremiumSince,
        ...derive(isPremiumEntitlementActive, revenueCatPremiumSince),
      };
    }),

  setRevenueCatPremium: (isPremiumEntitlementActive, optimistic = false) => {
    if (optimisticExpiryTimer) {
      clearTimeout(optimisticExpiryTimer);
      optimisticExpiryTimer = null;
    }
    const revenueCatPremiumSince = isPremiumEntitlementActive
      ? optimistic
        ? Date.now()
        : get().revenueCatPremiumSince
      : null;
    set({
      revenueCatPremium: isPremiumEntitlementActive,
      isReady: true,
      revenueCatPremiumSince,
      ...derive(get().backendPremium, revenueCatPremiumSince),
    });

    if (revenueCatPremiumSince !== null) {
      optimisticExpiryTimer = setTimeout(() => {
        const state = get();
        // Only clear it if it's still the same window (nothing newer, and
        // the backend hasn't already confirmed and cleared it itself).
        if (state.revenueCatPremiumSince === revenueCatPremiumSince) {
          set({
            revenueCatPremiumSince: null,
            ...derive(state.backendPremium, null),
          });
        }
      }, PENDING_GRACE_MS);
    }
  },

  reset: () => {
    if (optimisticExpiryTimer) {
      clearTimeout(optimisticExpiryTimer);
      optimisticExpiryTimer = null;
    }
    set({
      plan: SubscriptionPlan.STANDARD,
      isPremium: false,
      isReady: false,
      backendPremium: false,
      revenueCatPremium: false,
      revenueCatPremiumSince: null,
    });
  },
}));
