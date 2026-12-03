import { api } from "@/services/api";
import { CurrencyBase } from "../dto/currency.dto";

class CurrenciesService {
  async getCurrencies(): Promise<CurrencyBase[]> {
    const response = await api.get("/currencies");
    return response.data;
  }
}

export default new CurrenciesService();
