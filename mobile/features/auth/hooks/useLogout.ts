import { useAuthStore } from "./useAuthStore";

export function useLogout() {
  const logout = useAuthStore((s) => s.logout);
  return { logout };
}
