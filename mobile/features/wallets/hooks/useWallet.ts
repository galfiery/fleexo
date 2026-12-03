import { useSubscriptionStore } from "@/features/subscription/hooks/useSubscriptionStore";
import { UpdateWalletRequestDto } from "../dto/update-wallet.dto";
import {
  useCreateWalletMutation,
  useDeleteWalletMutation,
  useSetDefaultWalletMutation,
  useUpdateWalletMutation,
  useWalletsQuery,
} from "./useWalletData";
import { useWalletStore } from "./useWalletStore";

export function useWallet() {
  const { selectedWalletId, setSelectedWalletId } = useWalletStore();
  const isPremium = useSubscriptionStore((state) => state.isPremium);

  const { data: wallets = [], isLoading, error } = useWalletsQuery();
  const updateMutation = useUpdateWalletMutation();
  const createMutation = useCreateWalletMutation();
  const setDefaultMutation = useSetDefaultWalletMutation();
  const deleteMutation = useDeleteWalletMutation();

  const defaultWallet = wallets.find((w) => w.isDefault) ?? wallets[0];

  // Non-premium users are always pinned to the default wallet — they can't
  // switch wallets, so a stale non-default selection (e.g. left over from a
  // lapsed Premium subscription) must never surface as "selected" once
  // Premium is gone.
  const selectedWallet = isPremium
    ? (wallets.find((w) => w.id === selectedWalletId) ?? defaultWallet)
    : defaultWallet;

  return {
    wallets,
    selectedWallet,
    defaultWallet,
    isPremium,
    isLoading,
    error,
    selectWallet: (id: string) => setSelectedWalletId(id),
    updateWallet: (id: string, dto: UpdateWalletRequestDto) =>
      updateMutation.mutateAsync({ id, dto }),
    createWallet: createMutation.mutateAsync,
    setDefaultWallet: setDefaultMutation.mutateAsync,
    deleteWallet: deleteMutation.mutateAsync,
    isUpdating: updateMutation.loading,
    isCreating: createMutation.loading,
    isSettingDefault: setDefaultMutation.loading,
    isDeleting: deleteMutation.loading,
  };
}
