import { useWallet } from "@/features/wallets/hooks/useWallet";
import {
  useDownloadOverviewMutation,
  useOverviewQuery,
} from "./useExpensesOverviewQuery";
import { useOverviewStore } from "./useExpensesOverviewStore";

export function useExpensesOverview() {
  const { selectedWallet } = useWallet();
  const { format, setFormat, selectedRange, setSelectedRange } =
    useOverviewStore();

  const {
    data: overview = null,
    isLoading,
    error,
    refetch,
  } = useOverviewQuery(selectedWallet?.id, selectedRange);

  const downloadMutation = useDownloadOverviewMutation();

  return {
    format,
    setFormat,
    selectedRange,
    setSelectedRange,
    overview,
    loadingOverview: isLoading,
    error: error ? (error as any).message : null,
    reloadOverview: refetch,
    downloadExpenses: downloadMutation.mutateAsync,
    isDownloading: downloadMutation.isPending,
  };
}
