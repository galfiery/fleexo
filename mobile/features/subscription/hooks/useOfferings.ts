import { queryKeys } from "@/services/queryKeys";
import { useQuery } from "@tanstack/react-query";
import PurchasesService from "../services/purchases.service";

/** The current RevenueCat offering (its monthly/annual packages), for the
 * paywall to render. Configure the offering and its packages in the
 * RevenueCat dashboard — nothing here decides pricing or products. */
export function useOfferings() {
  return useQuery({
    queryKey: queryKeys.offerings,
    queryFn: () => PurchasesService.getOfferings(),
    enabled: PurchasesService.isEnabled,
    staleTime: 1000 * 60 * 30,
  });
}
