import { ExpenseGroupDetail } from "@/features/expenses/dto/expenses.dto";
import { create } from "zustand";

interface GroupExpensesUIState {
  selectedExpense: ExpenseGroupDetail | null;
  selectExpense: (expense: ExpenseGroupDetail) => void;
  clearSelectedExpense: () => void;
}

export const useGroupExpensesStore = create<GroupExpensesUIState>((set) => ({
  selectedExpense: null,
  selectExpense: (expense) => set({ selectedExpense: expense }),
  clearSelectedExpense: () => set({ selectedExpense: null }),
}));
