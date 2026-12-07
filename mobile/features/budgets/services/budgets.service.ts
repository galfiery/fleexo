import { ExpenseBase } from "@/features/expenses/dto/expenses.dto";
import { api } from "@/services/api";
import type { CreateBudgetRequest, UpdateBudgetRequest } from "@fleexo/shared";
import { BudgetBase } from "../dto/budget.dto";

class BudgetsService {
  async getBudgets(walletId?: string): Promise<BudgetBase[]> {
    const response = await api.get("/budgets", {
      params: walletId ? { walletId } : undefined,
    });
    return response.data;
  }

  async createBudget(dto: CreateBudgetRequest): Promise<BudgetBase> {
    const response = await api.post("/budgets", dto);
    return response.data;
  }

  async updateBudget(
    id: string,
    dto: UpdateBudgetRequest,
  ): Promise<BudgetBase> {
    const response = await api.put(`/budgets/${id}`, dto);
    return response.data;
  }

  async deleteBudget(id: string): Promise<void> {
    await api.delete(`/budgets/${id}`);
  }

  async pauseBudget(id: string): Promise<void> {
    await api.patch(`/budgets/${id}/pause`);
  }

  async resumeBudget(id: string): Promise<void> {
    await api.patch(`/budgets/${id}/resume`);
  }

  async getExpensesByBudget(budgetId: string): Promise<ExpenseBase[]> {
    const response = await api.get(`/budgets/${budgetId}/expenses`);
    return response.data;
  }
}

export default new BudgetsService();
