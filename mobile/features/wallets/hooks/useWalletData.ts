import { useInvalidatingMutation } from "@/hooks/useInvalidatingMutation";
import { queryKeys, staleAfter } from "@/services/queryKeys";
import { useQuery } from "@tanstack/react-query";
import { CreateWalletRequestDto } from "../dto/create-wallet.dto";
import { UpdateWalletRequestDto } from "../dto/update-wallet.dto";
import WalletsService from "../services/wallets.service";

export const useWalletsQuery = () => {
  return useQuery({
    queryKey: queryKeys.wallets,
    queryFn: () => WalletsService.getUserWallets(),
  });
};

export const useCreateWalletMutation = () =>
  useInvalidatingMutation({
    mutationFn: (dto: CreateWalletRequestDto) =>
      WalletsService.createWallet(dto),
    invalidateKeys: [queryKeys.wallets],
  });

export const useUpdateWalletMutation = () =>
  useInvalidatingMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateWalletRequestDto }) =>
      WalletsService.updateWallet(id, dto),
    invalidateKeys: [queryKeys.wallets],
  });

export const useSetDefaultWalletMutation = () =>
  useInvalidatingMutation({
    mutationFn: (id: string) => WalletsService.setDefaultWallet(id),
    invalidateKeys: staleAfter.walletSelection,
  });

export const useDeleteWalletMutation = () =>
  useInvalidatingMutation({
    mutationFn: (id: string) => WalletsService.deleteWallet(id),
    invalidateKeys: staleAfter.walletSelection,
  });
