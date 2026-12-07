/** Shortest password accepted at registration, reset and change. */
export const MIN_PASSWORD_LENGTH = 8;

/**
 * Longest password accepted when one is set, in UTF-8 bytes: bcrypt reads
 * only the first 72 bytes, so anything after them would be silently
 * ignored. 72 ASCII characters, fewer with accents or emoji.
 */
export const MAX_PASSWORD_BYTES = 72;

/**
 * Email format accepted at registration: something@something.something,
 * without spaces. Deliberately loose: it is the rule app versions already in
 * the stores apply, so anything they accept the server accepts too.
 */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Column sizes of the users table. */
export const MAX_EMAIL_LENGTH = 255;
export const MAX_NAME_LENGTH = 150;
