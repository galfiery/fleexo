import { handleAppError } from "@/errors/hooks/useAppError";
import { useMutation } from "@tanstack/react-query";
import ExpenseCategoryService from "../services/expense-categories.service";
import { ExpenseCategoryRow } from "./useExpenseCategoriesSettings";

export function useUpdateExpenseCategorySettings() {
  const mutation = useMutation({
    mutationFn: (rows: ExpenseCategoryRow[]) =>
      ExpenseCategoryService.syncExpenseCategories(rows),
    onError: (error) => handleAppError(error),
  });

  return {
    save: mutation.mutate,
    isSaving: mutation.isPending,
    error: mutation.error,
  };
}
