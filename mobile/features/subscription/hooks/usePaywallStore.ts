import { create } from "zustand";

interface PaywallState {
  visible: boolean;
  open: () => void;
  close: () => void;
}

/**
 * Deliberately separate from AppModalContext. That context holds a single
 * content slot — opening a second modal through it replaces whatever is
 * already showing there. Premium gates fire from inside forms that are
 * themselves rendered through that slot (e.g. TransactionForm's
 * recurrence picker), so routing the paywall through it would blow away
 * whatever the user had already typed into the form underneath. This gives
 * the paywall its own always-mounted host (see PaywallHost) that stacks as
 * a second native Modal on top, leaving the form behind it untouched.
 */
export const usePaywallStore = create<PaywallState>((set) => ({
  visible: false,
  open: () => set({ visible: true }),
  close: () => set({ visible: false }),
}));
