import { useCallback } from "react";
import { useAppModal } from "@/components/modals/context/AppModalContext";
import { usePaywallStore } from "./usePaywallStore";
import { useSubscriptionStore } from "./useSubscriptionStore";

/**
 * The single generic gate every Premium feature should go through. No
 * specific feature is gated yet — this hook is what future ones should
 * call, so the paywall behaves identically everywhere it's used.
 *
 * Usage:
 *   const { requirePremium } = useRequirePremium();
 *
 *   const handlePremiumAction = () => {
 *     if (!requirePremium()) return; // opens the paywall, stops here
 *     doTheActuallyPremiumThing();
 *   };
 *
 * The paywall itself renders through its own modal layer (PaywallHost/
 * usePaywallStore) rather than AppModalContext, since this gate is
 * routinely called from inside a form that's already showing through
 * AppModalContext's single content slot (e.g. the recurrence picker in
 * TransactionForm) — reusing that same slot would just replace the
 * form with the paywall in place, rather than opening on top of it.
 *
 * Two simultaneously-visible native <Modal>s don't reliably stack on
 * Android (the second one can fail to render at all until the first is
 * dismissed), so this explicitly closes whatever AppModalContext is
 * currently showing before opening the paywall, instead of leaving both
 * "open" at once and hoping they layer correctly. AppModalContext's
 * close() is a harmless no-op when nothing is open, so this is safe to
 * call unconditionally regardless of where requirePremium() is invoked
 * from.
 */
export function useRequirePremium() {
  const { close: closeAppModal } = useAppModal();
  const openPaywall = usePaywallStore((state) => state.open);
  const isPremium = useSubscriptionStore((state) => state.isPremium);

  /**
   * Returns true (and does nothing else) when the user already has
   * Premium. Otherwise closes whatever form/modal is currently open,
   * opens the paywall in its place, and returns false — callers should
   * bail out on a false return rather than proceeding.
   */
  const requirePremium = useCallback((): boolean => {
    if (isPremium) return true;

    closeAppModal();
    openPaywall();
    return false;
  }, [isPremium, closeAppModal, openPaywall]);

  return { requirePremium, isPremium };
}
