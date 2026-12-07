import { z } from 'zod';
import {
  MAX_BUDGET_DAY_OF_MONTH,
  MAX_TEXT_LENGTH,
} from '../../constants/limits';
import { amount, dateTime, optionalRowId, rowId } from '../common/fields';

const title = z.string().trim().min(1).max(MAX_TEXT_LENGTH);
const frequency = z.enum(['weekly', 'monthly']);
const type = z.enum(['standard', 'long']);
/** The app sends undefined, but the column takes 0 (Sunday) to 6. */
const dayOfWeek = z.int().min(0).max(6).nullable().optional();
const dayOfMonth = z
  .int()
  .min(1)
  .max(MAX_BUDGET_DAY_OF_MONTH)
  .nullable()
  .optional();

/**
 * A long budget runs between the dates it is given, so both must be there,
 * in order. A standard budget's period is computed by the server from its
 * frequency: the dates the app sends with it are ignored.
 */
const longBudgetDates = (
  budget: { type?: string; startDate?: string; endDate?: string },
  ctx: z.RefinementCtx,
) => {
  if (budget.type !== 'long') return;
  if (!budget.startDate || !budget.endDate) {
    for (const field of ['startDate', 'endDate'] as const) {
      if (!budget[field]) {
        ctx.addIssue({
          code: 'custom',
          path: [field],
          message: 'Required for a long budget',
        });
      }
    }
    return;
  }
  if (new Date(budget.startDate) >= new Date(budget.endDate)) {
    ctx.addIssue({
      code: 'custom',
      path: ['endDate'],
      message: 'Must be after startDate',
    });
  }
};

/** Body of POST /budgets. */
export const createBudgetSchema = z
  .object({
    title,
    amount,
    frequency,
    type,
    startDate: dateTime.optional(),
    endDate: dateTime.optional(),
    walletId: rowId,
    categoryId: rowId,
    dayOfWeek,
    dayOfMonth,
  })
  .superRefine(longBudgetDates);

export type CreateBudgetInput = z.infer<typeof createBudgetSchema>;
export type CreateBudgetRequest = z.input<typeof createBudgetSchema>;

/**
 * Body of PUT /budgets/:id. A field left out keeps its value; the app sends
 * the whole form. An empty walletId also keeps the current wallet.
 */
export const updateBudgetSchema = z
  .object({
    title: title.optional(),
    amount: amount.optional(),
    frequency: frequency.optional(),
    type: type.optional(),
    startDate: dateTime.optional(),
    endDate: dateTime.optional(),
    walletId: optionalRowId,
    categoryId: rowId.optional(),
    dayOfWeek,
    dayOfMonth,
  })
  .superRefine(longBudgetDates);

export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;
export type UpdateBudgetRequest = z.input<typeof updateBudgetSchema>;
