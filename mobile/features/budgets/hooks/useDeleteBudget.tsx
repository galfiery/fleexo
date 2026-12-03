import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { staleAfter } from "@/services/queryKeys";
import { useRouter } from "expo-router";
import BudgetsService from "../services/budgets.service";

export function useDeleteBudget() {
  const router = useRouter();

  const { mutateAsync, loading } = useInvalidatingMutation({
    mutationFn: (id: string) => BudgetsService.deleteBudget(id),
    invalidateKeys: staleAfter.budget,
    onSuccess: () => {
      router.replace("/(tabs)/budgets");
    },
  });

  return {
    deleteBudget: mutateAsync,
    loading,
  };
}
