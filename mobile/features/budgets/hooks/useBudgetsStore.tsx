import { create } from "zustand";
import { BudgetBase } from "../dto/budget.dto";

interface BudgetsStore {
  selectedBudget: BudgetBase | null;
  setSelectedBudget: (budget: BudgetBase) => void;
  clearSelectedBudget: () => void;
}

export const useBudgetsStore = create<BudgetsStore>((set) => ({
  selectedBudget: null,
  setSelectedBudget: (budget) => set({ selectedBudget: budget }),
  clearSelectedBudget: () => set({ selectedBudget: null }),
}));
