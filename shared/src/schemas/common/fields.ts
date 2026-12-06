import { z } from 'zod';
import { MAX_AMOUNT, MAX_ID_LENGTH } from '../../constants/limits';

/**
 * The id of a row. Only the column size is checked, not the UUID format:
 * some rows (currencies, system categories) were inserted by hand. Whether
 * the row exists and belongs to the user is checked by the services.
 */
export const rowId = z.string().min(1).max(MAX_ID_LENGTH);

/** An optional id where the app sends '' for "none": '' becomes undefined. */
export const optionalRowId = z
  .union([z.literal('').transform(() => undefined), rowId])
  .optional();

/** A money amount: finite, above zero, within DECIMAL(10,2). */
export const amount = z.number().positive().max(MAX_AMOUNT);

/** A calendar day, as the app sends it: YYYY-MM-DD. */
export const dateOnly = z.iso.date();
