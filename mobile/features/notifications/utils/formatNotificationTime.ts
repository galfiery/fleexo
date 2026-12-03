import { TFunction } from "i18next";
import dayjs from "dayjs";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** Compact "time ago" label, deliberately using numeral abbreviations
 * ("5m", "3h") rather than grammatical plurals ("5 minutes") so a single
 * string per language works for every count without i18next pluralization
 * rules. Falls back to a plain date once it's more than a week old. */
export function formatNotificationTime(
  dateString: string,
  t: TFunction,
): string {
  const date = dayjs(dateString);
  const diffMs = Date.now() - date.valueOf();

  if (diffMs < MINUTE_MS) return t("notifications.time.justNow");
  if (diffMs < HOUR_MS)
    return t("notifications.time.minutesAgo", {
      count: Math.floor(diffMs / MINUTE_MS),
    });
  if (diffMs < DAY_MS)
    return t("notifications.time.hoursAgo", {
      count: Math.floor(diffMs / HOUR_MS),
    });
  if (diffMs < 7 * DAY_MS)
    return t("notifications.time.daysAgo", {
      count: Math.floor(diffMs / DAY_MS),
    });

  return date.format("DD/MM/YYYY");
}
