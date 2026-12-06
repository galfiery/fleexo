import { z } from 'zod';
import { MAX_GROUP_MEMBERS, MAX_TEXT_LENGTH } from '../../constants/limits';
import {
  amount,
  dateOnly,
  optionalRowId,
  rowId,
  uniqueRowIds,
} from '../common/fields';

/**
 * Body of POST /groups/:groupId/expenses. ownerId is the member who paid
 * ('' or absent: the signed-in user). The app also sends currencyId, which
 * is dropped: a group expense is always in the group's currency. Whether
 * payer and participants belong to the group is checked by the service.
 */
export const createGroupExpenseSchema = z.object({
  categoryId: rowId,
  amount,
  description: z.string().max(MAX_TEXT_LENGTH).default(''),
  date: dateOnly,
  ownerId: optionalRowId,
  // A participant listed twice would get two shares of the split.
  splitByUsersIds: uniqueRowIds(MAX_GROUP_MEMBERS).pipe(z.array(rowId).min(1)),
});

export type CreateGroupExpenseInput = z.infer<typeof createGroupExpenseSchema>;
export type CreateGroupExpenseRequest = z.input<
  typeof createGroupExpenseSchema
>;

/** Body of PATCH /groups/:groupId/expenses: the same fields plus the expense id. */
export const updateGroupExpenseSchema = createGroupExpenseSchema.extend({
  id: rowId,
});

export type UpdateGroupExpenseInput = z.infer<typeof updateGroupExpenseSchema>;
export type UpdateGroupExpenseRequest = z.input<
  typeof updateGroupExpenseSchema
>;
