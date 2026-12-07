import { useState } from "react";
import { syncExpenseCategoriesSchema } from "@fleexo/shared";
import { useSchemaValid } from "@/hooks/useSchemaValid";
import { ExpenseCategory } from "../types/expense";

export type ExpenseCategoryRow = ExpenseCategory & {
  deleted?: boolean;
  __isNew?: boolean;
  isIncome?: boolean;
};

export function useExpenseCategorySettings(
  initialCategories: ExpenseCategory[],
  isIncome: boolean = false,
) {
  const [rows, setRows] = useState<ExpenseCategoryRow[]>(
    initialCategories.map((c) => ({ ...c, deleted: false })),
  );

  const updateRow = (id: string, changes: Partial<ExpenseCategoryRow>) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...changes } : r)),
    );
  };

  const markDeleted = (id: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, deleted: true } : r)),
    );
  };

  const addRow = () => {
    const newRow: ExpenseCategoryRow = {
      id: `new_${Date.now()}`,
      description: "",
      icon: "",
      color: "rgba(245, 158, 11, 0.5)",
      isIncome: isIncome,
      code: "",
      deleted: false,
      __isNew: true,
    };
    setRows((prev) => [...prev, newRow]);
  };

  const visibleRows = rows.filter((r) => !r.deleted);
  // Same rules as the server's sync: a row that stays needs a name (up to
  // 45 characters), an icon and a color; deleted rows may be empty.
  const hasInvalidRows = !useSchemaValid(syncExpenseCategoriesSchema, {
    categories: rows,
  });

  return { rows, visibleRows, updateRow, markDeleted, addRow, hasInvalidRows };
}
