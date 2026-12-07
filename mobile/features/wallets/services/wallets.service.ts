import { ExpenseBase } from "@/features/expenses/dto/expenses.dto";
import { api } from "@/services/api";
import type { WalletRequest } from "@fleexo/shared";
import { WalletBase } from "../dto/wallet.dto";

class WalletsService {
  async getUserWallets(): Promise<WalletBase[]> {
    const response = await api.get(`/wallets`);
    return response.data;
  }

  async getExpensesByWallet(walletId: string): Promise<ExpenseBase[]> {
    const response = await api.get(`/wallets/${walletId}/expenses`);
    return response.data;
  }

  async createWallet(dto: WalletRequest): Promise<WalletBase> {
    const response = await api.post("/wallets", dto);
    return response.data;
  }

  async updateWallet(id: string, dto: WalletRequest): Promise<WalletBase> {
    const response = await api.patch(`/wallets/${id}`, dto);
    return response.data;
  }

  async setDefaultWallet(id: string): Promise<WalletBase> {
    const response = await api.patch(`/wallets/${id}/default`);
    return response.data;
  }

  async deleteWallet(id: string): Promise<void> {
    await api.delete(`/wallets/${id}`);
  }
}

export default new WalletsService();
