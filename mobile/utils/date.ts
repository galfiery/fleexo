import dayjs from "dayjs";

/**
 * Formats a Date as "YYYY-MM-DD" in the device's timezone. Not
 * toISOString(), which is UTC and yields the previous day right after
 * midnight in timezones ahead of it.
 */
export function toDateOnly(date: Date): string {
  return dayjs(date).format("YYYY-MM-DD");
}

/**
 * Parses a backend "YYYY-MM-DD" date as local midnight — the inverse of
 * toDateOnly. new Date("YYYY-MM-DD") would parse it as UTC instead.
 */
export function parseDateOnly(value: string): Date {
  return dayjs(value).toDate();
}
