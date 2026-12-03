import { create } from "zustand";
import { RegisterRequestDto } from "../dto/auth.dto";

interface RegisterStore {
  formData: RegisterRequestDto | null;
  setFormData: (data: RegisterRequestDto) => void;
  clear: () => void;
}

export const useRegisterStore = create<RegisterStore>((set) => ({
  formData: null,
  setFormData: (data) => set({ formData: data }),
  clear: () => set({ formData: null }),
}));
