import { useWallet } from "@/features/wallets/hooks/useWallet";
import { queryKeys } from "@/services/queryKeys";
import { useQuery } from "@tanstack/react-query";
import { BudgetBase } from "../dto/budget.dto";
import BudgetsService from "../services/budgets.service";

export const useBudgetsQuery = () => {
  const { selectedWallet } = useWallet();

  return useQuery<BudgetBase[]>({
    queryKey: queryKeys.budgets.byWallet(selectedWallet?.id),
    queryFn: () => BudgetsService.getBudgets(selectedWallet?.id),
    enabled: !!selectedWallet?.id,
  });
};
