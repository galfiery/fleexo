import { StatisticsRangeFilter } from "@/features/expenses/dto/expense-overview.dto";
import { queryKeys } from "@/services/queryKeys";
import { useMutation, useQuery } from "@tanstack/react-query";
import ExpensesOverviewService from "../services/expenses-overview.service";

export type ExportFileType = "csv" | "pdf";

export const useOverviewQuery = (
  walletId?: string,
  range?: StatisticsRangeFilter | null,
) => {
  return useQuery({
    queryKey: queryKeys.expensesOverview.byRange(walletId, range),
    queryFn: () =>
      ExpensesOverviewService.getExpensesOverview(range!, walletId!),
    enabled: !!walletId && !!range,
  });
};

export const useDownloadOverviewMutation = () => {
  return useMutation({
    mutationFn: ({
      walletId,
      period,
      fileType,
      language,
    }: {
      walletId: string;
      period: StatisticsRangeFilter;
      fileType: ExportFileType;
      language: string;
    }) =>
      ExpensesOverviewService.downloadExpenses(
        walletId,
        period,
        fileType,
        language,
      ),
  });
};
