import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface WalletState {
  selectedWalletId: string | null;
  setSelectedWalletId: (id: string | null) => void;
}

export const useWalletStore = create<WalletState>()(
  persist(
    (set) => ({
      selectedWalletId: null,
      setSelectedWalletId: (id) => set({ selectedWalletId: id }),
    }),
    {
      name: "wallet-storage",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
