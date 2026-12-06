import { api } from "@/services/api";
import type {
  CreateRecurringTransactionRequest,
  UpdateRecurringTransactionRequest,
} from "@fleexo/shared";
import { RecurringTransactionBase } from "../dto/recurring-transaction.dto";

class RecurringTransactionsService {
  async getAll(): Promise<RecurringTransactionBase[]> {
    const response = await api.get("/recurring-transactions");
    return response.data;
  }

  async getOne(id: string): Promise<RecurringTransactionBase> {
    const response = await api.get(`/recurring-transactions/${id}`);
    return response.data;
  }

  async create(
    dto: CreateRecurringTransactionRequest,
  ): Promise<RecurringTransactionBase> {
    const response = await api.post("/recurring-transactions", dto);
    return response.data;
  }

  async update(
    id: string,
    dto: UpdateRecurringTransactionRequest,
  ): Promise<RecurringTransactionBase> {
    const response = await api.patch(`/recurring-transactions/${id}`, dto);
    return response.data;
  }

  // Pause — soft: keeps the template and everything it already generated,
  // only stops future generation. Used exclusively from the centralized
  // "Manage recurring" modal now (see ManageRecurringModal.tsx) — the
  // normal expense/income edit screen no longer offers this.
  async pause(id: string): Promise<void> {
    return api.patch(`/recurring-transactions/${id}/pause`);
  }

  async resume(id: string): Promise<void> {
    return api.patch(`/recurring-transactions/${id}/resume`);
  }

  // Permanent delete — distinct from pause above. DELETE here is a genuine
  // hard delete on the backend (see RecurringTransactionsController), not
  // the old stop-via-DELETE this app used before centralized management
  // existed.
  async remove(id: string): Promise<void> {
    return api.delete(`/recurring-transactions/${id}`);
  }
}

export default new RecurringTransactionsService();
