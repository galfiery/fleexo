import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { AppColors, darkColors, lightColors } from "./colors";

interface ThemeState {
  isDark: boolean;
  toggleTheme: () => void;
}

const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      isDark: false,
      toggleTheme: () => set((state) => ({ isDark: !state.isDark })),
    }),
    {
      name: "fleexo-theme",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

export function useTheme(): {
  isDark: boolean;
  toggleTheme: () => void;
  colors: AppColors;
} {
  const { isDark, toggleTheme } = useThemeStore();
  return {
    isDark,
    toggleTheme,
    colors: isDark ? darkColors : lightColors,
  };
}
