import { z } from 'zod';
import { MAX_GROUP_MEMBERS, MAX_TEXT_LENGTH } from '../../constants/limits';
import { color, icon, rowId, uniqueRowIds } from '../common/fields';

const name = z.string().trim().min(1).max(MAX_TEXT_LENGTH);
/**
 * Optional: null, '' or only spaces leave the group without one, all
 * parsed as null (stored as NULL, never as an empty string). Not built on
 * the common `description`: the length must be checked after trimming, and
 * Zod runs `.max()` and `.trim()` in the order they are chained.
 */
const description = z
  .string()
  .trim()
  .max(MAX_TEXT_LENGTH)
  .transform((text) => text || null)
  .nullable()
  .optional();

/**
 * Body of POST /groups. usersIds may only hold the creator: everyone else
 * joins through an invite (checked by the service). The app also sends
 * ownerId, which is dropped: the owner is always the signed-in user.
 */
export const createGroupSchema = z.object({
  name,
  description,
  icon,
  color,
  currencyId: rowId,
  usersIds: uniqueRowIds(MAX_GROUP_MEMBERS).optional(),
});

export type CreateGroupInput = z.infer<typeof createGroupSchema>;
export type CreateGroupRequest = z.input<typeof createGroupSchema>;

/**
 * Body of PATCH /groups/:id. A field left out keeps its value; currencyId is
 * always sent by the app. usersIds, when present, lists the members to keep.
 * Anything else (id, ownerId, createdAt, ...) is dropped.
 */
export const updateGroupSchema = z.object({
  name: name.optional(),
  description,
  icon: icon.optional(),
  color: color.optional(),
  currencyId: rowId,
  usersIds: uniqueRowIds(MAX_GROUP_MEMBERS).optional(),
});

export type UpdateGroupInput = z.infer<typeof updateGroupSchema>;
export type UpdateGroupRequest = z.input<typeof updateGroupSchema>;

/**
 * Body of POST /groups/invites/accept. The token travels in the body, not
 * the URL, so it doesn't end up in access or proxy logs.
 */
export const acceptGroupInviteSchema = z.object({
  token: z.string().trim().min(1),
});

export type AcceptGroupInviteInput = z.infer<typeof acceptGroupInviteSchema>;
export type AcceptGroupInviteRequest = z.input<typeof acceptGroupInviteSchema>;
