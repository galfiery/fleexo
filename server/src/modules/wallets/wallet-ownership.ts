import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Wallet } from './entities/wallet.entity';

/**
 * Guards every place a wallet id from a request body gets attached to
 * another row (expense, recurring transaction, budget). Someone else's
 * wallet is reported as not found, so the id can't be used to probe for
 * other users' wallets. A blank id is rejected before querying: a where
 * with `id: undefined` drops the condition and would match any wallet.
 *
 * A plain function over the Wallet repository, not a WalletsService
 * method: WalletsModule depends on ExpensesModule, so the modules that
 * need this check register Wallet with TypeOrmModule.forFeature instead
 * of importing WalletsModule, which would create a circular dependency.
 */
export async function assertOwnedWallet(
  walletRepo: Repository<Wallet>,
  walletId: string | null | undefined,
  userId: string,
): Promise<void> {
  const exists =
    !!walletId &&
    (await walletRepo.exists({ where: { id: walletId, ownerId: userId } }));
  if (!exists) throw new NotFoundException('Wallet not found');
}
