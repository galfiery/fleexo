import { api } from "@/services/api";
import { CreateExpenseCategoryRequestDto } from "../dto/create-expense-category.dto";
import { ExpenseCategoryBase } from "../dto/expense-category.dto";
import { UpdateExpenseCategoryRequestDto } from "../dto/update-expense-category.dto";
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
    payload: CreateExpenseCategoryRequestDto,
  ): Promise<ExpenseCategoryBase> {
    const response = await api.post("/expense-categories", payload);
    return response.data;
  }

  async updateExpenseCategory(
    id: string,
    payload: UpdateExpenseCategoryRequestDto,
  ): Promise<ExpenseCategoryBase> {
    const response = await api.put(`/expense-categories/${id}`, payload);
    return response.data;
  }

  async syncExpenseCategories(categories: ExpenseCategoryRow[]): Promise<void> {
    await api.put("/expense-categories/sync", { categories });
  }

  async getCategoryIdsWithBudgets(): Promise<string[]> {
    const response = await api.get("/expense-categories/with-budgets");
    return response.data;
  }
}

export default new ExpenseCategoriesService();
