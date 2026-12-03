import { handleAppError } from "@/errors/hooks/useAppError";
import { useState } from "react";
import AuthService from "../services/auth.service";
import { useLogout } from "./useLogout";

export function useDeleteAccount() {
  const { logout } = useLogout();
  const [loading, setLoading] = useState(false);

  const deleteAccount = async () => {
    setLoading(true);
    try {
      await AuthService.deleteAccount();

      await logout();
    } catch (error) {
      handleAppError(error);
    } finally {
      setLoading(false);
    }
  };

  return {
    deleteAccount,
    loading,
  };
}
