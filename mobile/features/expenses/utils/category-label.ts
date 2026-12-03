import { Translate } from "@/types/i18n";
import { ExpenseCategoryBase } from "../dto/expense-category.dto";

/**
 * Display name of a category: user-created categories (with an owner) carry
 * their own free-text description, built-in ones are translated by code.
 */
export function getCategoryLabel(
  category:
    | Pick<ExpenseCategoryBase, "ownerId" | "description" | "code">
    | null
    | undefined,
  t: Translate,
): string {
  if (!category) return "";
  if (category.ownerId) return category.description ?? "";
  return category.code ? t(`pages.expenses.categories.${category.code}`) : "";
}
