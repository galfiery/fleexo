import { z } from 'zod';
import { MAX_TEXT_LENGTH } from '../../constants/limits';

/** Body of POST /wallets and PATCH /wallets/:id: only the title is editable. */
export const walletSchema = z.object({
  title: z.string().trim().min(1).max(MAX_TEXT_LENGTH),
});

export type WalletInput = z.infer<typeof walletSchema>;
export type WalletRequest = z.input<typeof walletSchema>;
