import { z } from 'zod';
import { MAX_TEXT_LENGTH } from '../../constants/limits';
import { amount, dateOnly, optionalRef, rowId } from '../common/fields';

const frequency = z.enum(['daily', 'weekly', 'monthly']);
const description = z.string().max(MAX_TEXT_LENGTH);

/**
 * Body of POST /recurring-transactions. `date` is the first occurrence and,
 * for a monthly series, the day it repeats on. Unlike a single expense the
 * currency is required: there is no fallback to the owner's. ownerId, which
 * the app sends, is dropped.
 */
export const createRecurringTransactionSchema = z.object({
  description: description.optional(),
  categoryId: rowId,
  amount,
  isIncome: z.boolean().optional(),
  currencyId: rowId,
  walletId: optionalRef,
  groupId: optionalRef,
  budgetId: optionalRef,
  date: dateOnly,
  frequency,
});

export type CreateRecurringTransactionInput = z.infer<
  typeof createRecurringTransactionSchema
>;
export type CreateRecurringTransactionRequest = z.input<
  typeof createRecurringTransactionSchema
>;

/**
 * Body of PATCH /recurring-transactions/:id. A field left out keeps its
 * value, and so does an empty currencyId. A new `date` re-anchors the series
 * from now on. isActive changes only through pause/resume, and groupId and
 * isIncome never change: all three are dropped.
 */
export const updateRecurringTransactionSchema = z.object({
  description: description.nullable().optional(),
  categoryId: rowId.optional(),
  amount: amount.optional(),
  currencyId: optionalRef,
  walletId: optionalRef,
  budgetId: optionalRef,
  frequency: frequency.optional(),
  date: dateOnly.optional(),
});

export type UpdateRecurringTransactionInput = z.infer<
  typeof updateRecurringTransactionSchema
>;
export type UpdateRecurringTransactionRequest = z.input<
  typeof updateRecurringTransactionSchema
>;
