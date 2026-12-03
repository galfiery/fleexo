import { queryKeys } from "@/services/queryKeys";
import { useQuery } from "@tanstack/react-query";
import ExpenseCategoriesService from "../services/expense-categories.service";

// IDs of the current user's categories that back at least one budget — used
// to disable deleting a category a budget still depends on.
export function useCategoryBudgetUsage() {
  const { data: categoryIdsWithBudgets = [], isLoading } = useQuery({
    queryKey: queryKeys.categoriesWithBudgets,
    queryFn: () => ExpenseCategoriesService.getCategoryIdsWithBudgets(),
  });

  return { categoryIdsWithBudgets, isLoading };
}
