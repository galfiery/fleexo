import { api } from "@/services/api";
import { CreateExpenseRequestDto } from "../dto/create-expense.dto";
import { ExpenseBase } from "../dto/expenses.dto";
import { UpdateExpenseRequestDto } from "../dto/update-expense.dto";

class ExpensesService {
  async getExpenses(): Promise<ExpenseBase[]> {
    const response = await api.get("/expenses");
    return response.data;
  }

  async createExpense(dto: CreateExpenseRequestDto) {
    return api.post("/expenses", dto);
  }

  async updateExpense(id: string, dto: UpdateExpenseRequestDto): Promise<any> {
    return api.patch(`/expenses/${id}`, dto);
  }

  async deleteExpense(id: string): Promise<any> {
    return api.delete(`/expenses/${id}`);
  }
}

export default new ExpensesService();
