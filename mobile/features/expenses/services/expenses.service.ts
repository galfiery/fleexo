import { api } from "@/services/api";
import type {
  CreateExpenseRequest,
  UpdateExpenseRequest,
} from "@fleexo/shared";
import { ExpenseBase } from "../dto/expenses.dto";

class ExpensesService {
  async getExpenses(): Promise<ExpenseBase[]> {
    const response = await api.get("/expenses");
    return response.data;
  }

  async createExpense(dto: CreateExpenseRequest) {
    return api.post("/expenses", dto);
  }

  async updateExpense(id: string, dto: UpdateExpenseRequest): Promise<any> {
    return api.patch(`/expenses/${id}`, dto);
  }

  async deleteExpense(id: string): Promise<any> {
    return api.delete(`/expenses/${id}`);
  }
}

export default new ExpensesService();
