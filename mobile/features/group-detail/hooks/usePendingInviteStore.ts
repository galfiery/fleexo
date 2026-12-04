import { create } from "zustand";

interface PendingInviteState {
  token: string | null;
  setToken: (token: string | null) => void;
}

/**
 * Remembers an invite link opened while logged out, so it can be resumed
 * once the user is in: app/invite/[token].tsx stores it before sending
 * the user to login, and app/(tabs)/_layout.tsx redirects back to it.
 * In-memory only — it doesn't survive an app restart.
 */
export const usePendingInviteStore = create<PendingInviteState>((set) => ({
  token: null,
  setToken: (token) => set({ token }),
}));
