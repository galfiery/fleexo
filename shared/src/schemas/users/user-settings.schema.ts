import { z } from 'zod';
import {
  MAX_ALIAS_LENGTH,
  MAX_APP_VERSION_LENGTH,
} from '../../constants/limits';
import { personName } from '../auth/fields';
import { rowId } from '../common/fields';

/**
 * PATCH /user-settings. Every field is optional: the profile screen sends
 * the names and alias, the preferences screen only the currency. An empty
 * alias clears it. Old apps also send weekly/monthly/yearly budgets, which
 * the server never stored; they are dropped.
 */
export const updateUserSettingsSchema = z.object({
  firstName: personName.optional(),
  lastName: personName.optional(),
  alias: z.string().trim().max(MAX_ALIAS_LENGTH).optional(),
  currencyId: rowId.optional(),
});

export type UpdateUserSettingsInput = z.infer<typeof updateUserSettingsSchema>;
export type UpdateUserSettingsRequest = z.input<
  typeof updateUserSettingsSchema
>;

/** PATCH /users/app-version, sent once per app open. */
export const appVersionSchema = z.object({
  appVersion: z.string().trim().min(1).max(MAX_APP_VERSION_LENGTH),
});

export type AppVersionInput = z.infer<typeof appVersionSchema>;
export type AppVersionRequest = z.input<typeof appVersionSchema>;
