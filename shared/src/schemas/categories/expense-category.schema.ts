import { z } from 'zod';
import {
  MAX_CATEGORY_TEXT_LENGTH,
  MAX_COLOR_LENGTH,
  MAX_ICON_LENGTH,
} from '../../constants/limits';
import { optionalRef, rowId } from '../common/fields';

const text = z.string().trim().min(1).max(MAX_CATEGORY_TEXT_LENGTH);
const icon = z.string().min(1).max(MAX_ICON_LENGTH);
const color = z.string().min(1).max(MAX_COLOR_LENGTH);

/** POST /expense-categories. The owner is always the signed-in user. */
export const createExpenseCategorySchema = z.object({
  code: text,
  description: text,
  isIncome: z.boolean().optional(),
  walletId: optionalRef,
  icon,
  color,
});

export type CreateExpenseCategoryInput = z.infer<
  typeof createExpenseCategorySchema
>;
export type CreateExpenseCategoryRequest = z.input<
  typeof createExpenseCategorySchema
>;

/**
 * One row of the app's category settings screen. A row the user added and
 * then removed before saving is sent with `deleted` and an empty
 * description and icon, so those are required only for rows that stay.
 * `id` is the category's own, or a temporary `new_...` one for a new row.
 * Other row fields the app keeps (`__isNew`, `code`, `locked`, ...) are
 * dropped.
 */
const syncItem = z
  .object({
    id: rowId,
    description: z.string().trim().max(MAX_CATEGORY_TEXT_LENGTH).optional(),
    icon: z.string().max(MAX_ICON_LENGTH).optional(),
    color: z.string().max(MAX_COLOR_LENGTH).optional(),
    isIncome: z.boolean().nullable().optional(),
    walletId: optionalRef,
    deleted: z.boolean().optional(),
  })
  .superRefine((item, ctx) => {
    if (item.deleted) return;
    for (const key of ['description', 'icon', 'color'] as const) {
      if (!item[key]) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: 'Required unless the category is deleted',
        });
      }
    }
  });

/** PUT /expense-categories/sync: the whole list the user saved. */
export const syncExpenseCategoriesSchema = z.object({
  categories: z.array(syncItem),
});

export type SyncExpenseCategoryItem = z.infer<typeof syncItem>;
export type SyncExpenseCategoriesInput = z.infer<
  typeof syncExpenseCategoriesSchema
>;
export type SyncExpenseCategoriesRequest = z.input<
  typeof syncExpenseCategoriesSchema
>;
