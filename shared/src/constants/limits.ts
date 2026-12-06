/** Column sizes and ranges of the database, so that a body that would not fit
 * answers 400 instead of failing on insert. */

/** Ids are CHAR(36) columns. */
export const MAX_ID_LENGTH = 36;

/** Amounts are DECIMAL(10,2) columns. */
export const MAX_AMOUNT = 99_999_999.99;

/** Most free-text columns are VARCHAR(255). */
export const MAX_TEXT_LENGTH = 255;

/** Last day a monthly budget may renew on: every month has it. */
export const MAX_BUDGET_DAY_OF_MONTH = 28;

export const MAX_GROUP_ICON_LENGTH = 191;
export const MAX_GROUP_COLOR_LENGTH = 25;
