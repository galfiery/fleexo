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

/** Icon and color columns of groups and categories. */
export const MAX_ICON_LENGTH = 191;
export const MAX_COLOR_LENGTH = 25;

/** Category code and description are VARCHAR(45). */
export const MAX_CATEGORY_TEXT_LENGTH = 45;

/** users.alias is VARCHAR(200). */
export const MAX_ALIAS_LENGTH = 200;

/** users.app_version is VARCHAR(20). */
export const MAX_APP_VERSION_LENGTH = 20;

/** Longest feedback message; the app's feedback form uses the same limit. */
export const MAX_FEEDBACK_LENGTH = 2000;

/**
 * Most ids in a list of group members (a group's usersIds, the participants
 * of a split). Not a product rule: a bound well above any real group, so an
 * oversized body answers 400 instead of turning into thousands of rows.
 */
export const MAX_GROUP_MEMBERS = 100;
