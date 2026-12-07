import { useState } from "react";
import type { CreateExpenseCategoryRequest } from "@fleexo/shared";
import { ExpenseCategoryBase } from "../dto/expense-category.dto";
import ExpenseCategoriesService from "../services/expense-categories.service";

type LoadExpenseCategoriesParams = {
  walletId?: string;
  income?: boolean;
};

export function useExpenseCategories() {
  const [expenseCategories, setExpenseCategories] = useState<
    ExpenseCategoryBase[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadExpenseCategories = async (
    params?: LoadExpenseCategoriesParams,
  ) => {
    try {
      setLoading(true);
      setError(null);

      const data = await ExpenseCategoriesService.getExpenseCategories(params);
      setExpenseCategories(data);
    } catch (err: any) {
      setError(err?.message ?? "Errore durante il caricamento");
    } finally {
      setLoading(false);
    }
  };

  const createExpenseCategory = async (
    payload: CreateExpenseCategoryRequest,
  ) => {
    try {
      setLoading(true);
      setError(null);

      const newCategory =
        await ExpenseCategoriesService.createExpenseCategory(payload);
      setExpenseCategories((prev) => [...prev, newCategory]);
      return newCategory;
    } catch (err: any) {
      setError(err?.message ?? "Errore durante la creazione della categoria");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    expenseCategories,
    loading,
    error,
    reload: loadExpenseCategories,
    createExpenseCategory,
  };
}
