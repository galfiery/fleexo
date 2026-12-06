import { create } from "zustand";
import type { RegisterRequest } from "@fleexo/shared";

interface RegisterStore {
  formData: RegisterRequest | null;
  setFormData: (data: RegisterRequest) => void;
  clear: () => void;
}

export const useRegisterStore = create<RegisterStore>((set) => ({
  formData: null,
  setFormData: (data) => set({ formData: data }),
  clear: () => set({ formData: null }),
}));
