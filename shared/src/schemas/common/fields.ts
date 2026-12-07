import { z } from 'zod';
import {
  MAX_AMOUNT,
  MAX_COLOR_LENGTH,
  MAX_ICON_LENGTH,
  MAX_ID_LENGTH,
  MAX_TEXT_LENGTH,
} from '../../constants/limits';

/**
 * The id of a row. Only the column size is checked, not the UUID format:
 * some rows (currencies, system categories) were inserted by hand. Whether
 * the row exists and belongs to the user is checked by the services.
 */
export const rowId = z.string().min(1).max(MAX_ID_LENGTH);

/**
 * A list of ids where each row counts once: repeated ids are dropped,
 * keeping the first occurrence's order. For lists that become one row per
 * id, such as the participants an expense is split among. `max` bounds the
 * list as sent, repeated ids included.
 */
export const uniqueRowIds = (max: number) =>
  z
    .array(rowId)
    .max(max)
    .transform((ids) => [...new Set(ids)]);

/** An optional id where the app sends '' for "none": '' becomes undefined. */
export const optionalRowId = z
  .union([z.literal('').transform(() => undefined), rowId])
  .optional();

/**
 * An optional link to another row (currency, wallet, budget). null or ''
 * mean "none" and both become null; absent leaves the server's default.
 */
export const optionalRef = z
  .union([z.literal('').transform(() => null), rowId])
  .nullable()
  .optional();

/** A money amount: finite, above zero, within DECIMAL(10,2). */
export const amount = z.number().positive().max(MAX_AMOUNT);

/** A calendar day, as the app sends it: YYYY-MM-DD. */
export const dateOnly = z.iso.date();

/**
 * A point in time: an ISO date-time (what JSON.stringify makes of a Date,
 * e.g. 2026-12-05T23:00:00.000Z) or a plain YYYY-MM-DD.
 */
export const dateTime = z.union([
  z.iso.datetime({ offset: true }),
  z.iso.date(),
]);

/** The icon of a group or category: an emoji or an icon name. */
export const icon = z.string().min(1).max(MAX_ICON_LENGTH);

/** The color of a group or category, as a CSS color string. */
export const color = z.string().min(1).max(MAX_COLOR_LENGTH);

/**
 * The free-text description of an expense (personal or group) or a
 * recurring transaction, kept as written (not trimmed). Each schema adds
 * whether it may be left out or cleared.
 */
export const description = z.string().max(MAX_TEXT_LENGTH);
