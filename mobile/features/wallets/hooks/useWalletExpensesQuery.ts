import { queryKeys } from "@/services/queryKeys";
import { useQuery } from "@tanstack/react-query";
import WalletsService from "../services/wallets.service";

export const useWalletExpensesQuery = (walletId?: string) => {
  return useQuery({
    queryKey: queryKeys.expenses.byWallet(walletId),
    queryFn: () => WalletsService.getExpensesByWallet(walletId!),
    enabled: !!walletId,
  });
};
