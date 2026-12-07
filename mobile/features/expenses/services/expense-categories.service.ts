import { api } from "@/services/api";
import type {
  CreateExpenseCategoryRequest,
  SyncExpenseCategoriesRequest,
} from "@fleexo/shared";
import { ExpenseCategoryBase } from "../dto/expense-category.dto";
import { ExpenseCategoryRow } from "../hooks/useExpenseCategoriesSettings";

class ExpenseCategoriesService {
  async getExpenseCategories(params?: {
    walletId?: string;
    income?: boolean;
  }): Promise<ExpenseCategoryBase[]> {
    const { walletId, income } = params || {};

    let url = "/expense-categories";

    if (walletId) url += `/${walletId}`;

    const queryParams: string[] = [];

    if (income !== undefined) queryParams.push(`income=${income}`);

    if (queryParams.length) url += `?${queryParams.join("&")}`;

    const response = await api.get(url);
    return response.data;
  }

  async createExpenseCategory(
    payload: CreateExpenseCategoryRequest,
  ): Promise<ExpenseCategoryBase> {
    const response = await api.post("/expense-categories", payload);
    return response.data;
  }

  async syncExpenseCategories(categories: ExpenseCategoryRow[]): Promise<void> {
    await api.put("/expense-categories/sync", {
      categories,
    } satisfies SyncExpenseCategoriesRequest);
  }

  async getCategoryIdsWithBudgets(): Promise<string[]> {
    const response = await api.get("/expense-categories/with-budgets");
    return response.data;
  }
}

export default new ExpenseCategoriesService();
