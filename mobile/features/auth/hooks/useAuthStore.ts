import { configureApiAuth } from "@/services/api";
import { queryClient } from "@/services/queryClient";
import { create, StateCreator } from "zustand";
import { LoginResponseDto } from "../dto/auth.dto";
import { UserDetail } from "../dto/user.dto";
import AuthService from "../services/auth.service";

interface AuthState {
  token: string | null;
  user: UserDetail | null;
  isLoggedIn: boolean;

  setUser: (user: UserDetail | null) => void;
  loadToken: () => Promise<void>;
  startSession: (result: LoginResponseDto) => Promise<void>;
  setToken: (token: string) => Promise<void>;
  logout: () => Promise<void>;
}

let isLoggingOut = false;

const authStateCreator: StateCreator<AuthState> = (set, get) => ({
  token: null,
  user: null,
  isLoggedIn: false,

  setUser: (user) => set({ user }),

  loadToken: async () => {
    const token = await AuthService.getToken();
    const user = await AuthService.getUser();
    set({ token, user, isLoggedIn: !!token });
  },

  /** Persists and activates the session returned by any login method. */
  startSession: async ({ accessToken, user }) => {
    await AuthService.saveToken(accessToken);
    await AuthService.saveUser(user);
    set({ token: accessToken, user, isLoggedIn: true });
  },

  /**
   * Replaces the token of the current session, keeping its user: after a
   * password change, which revokes the old one. In memory first, so the
   * requests sent from now on already use it.
   */
  setToken: async (token) => {
    if (!get().isLoggedIn) return;
    set({ token });
    await AuthService.saveToken(token);
  },

  logout: async () => {
    if (isLoggingOut) return;
    isLoggingOut = true;

    try {
      await queryClient.cancelQueries();
      await AuthService.logout();
    } catch (e) {
      console.error("Error during logout:", e);
    } finally {
      set({ token: null, user: null, isLoggedIn: false });
      queryClient.clear();
      isLoggingOut = false;
    }
  },
});

export const useAuthStore = create<AuthState>(authStateCreator);

configureApiAuth({
  getToken: () => useAuthStore.getState().token,
  onUnauthorized: () => useAuthStore.getState().logout(),
});
