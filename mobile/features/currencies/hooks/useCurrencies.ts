import { useEffect, useState } from "react";
import { CurrencyBase } from "../dto/currency.dto";
import CurrenciesService from "../services/currencies.service";

export function useCurrencies() {
  const [currencies, setCurrencies] = useState<CurrencyBase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCurrencies = async () => {
    try {
      setLoading(true);
      const data = await CurrenciesService.getCurrencies();
      setCurrencies(data);
      setError(null);
    } catch (err: any) {
      setError(err.message ?? "Errore durante il caricamento");
      setCurrencies([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCurrencies();
  }, []);

  return {
    currencies,
    setCurrencies,
    loading,
    error,
    reload: () => loadCurrencies(),
  };
}
