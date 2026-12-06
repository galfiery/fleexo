import { z } from 'zod';
import { MAX_TEXT_LENGTH } from '../../constants/limits';
import { amount, dateOnly, optionalRef, rowId } from '../common/fields';

const description = z.string().max(MAX_TEXT_LENGTH);

/**
 * Body of POST /expenses, a personal expense or income.
 *
 * Dropped: `id` (some app versions send one; the server always generates
 * it) and `ownerId` (always the signed-in user). currencyId null, '' or
 * absent means the owner's currency.
 */
export const createExpenseSchema = z.object({
  description: description.optional(),
  categoryId: rowId,
  amount,
  isIncome: z.boolean().optional(),
  currencyId: optionalRef,
  date: dateOnly,
  budgetId: optionalRef,
  walletId: optionalRef,
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type CreateExpenseRequest = z.input<typeof createExpenseSchema>;

/**
 * Body of PATCH /expenses/:id. A field left out keeps its value.
 * currencyId null or '' also keeps it (the column cannot be empty);
 * budgetId and walletId null or '' detach the expense; description may be
 * cleared with null. ownerId and id are dropped.
 */
export const updateExpenseSchema = z.object({
  description: description.nullable().optional(),
  categoryId: rowId.optional(),
  amount: amount.optional(),
  isIncome: z.boolean().optional(),
  currencyId: optionalRef,
  date: dateOnly.optional(),
  budgetId: optionalRef,
  walletId: optionalRef,
});

export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
export type UpdateExpenseRequest = z.input<typeof updateExpenseSchema>;
