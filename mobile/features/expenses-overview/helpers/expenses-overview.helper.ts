import {
  StatisticsFormat,
  StatisticsRangeFilter,
} from "@/features/expenses/dto/expense-overview.dto";
import dayjs from "dayjs";

export function buildRangeByFormat(
  format: StatisticsFormat,
  referenceDate: Date = new Date(),
): Pick<StatisticsRangeFilter, "start" | "end"> {
  const now = referenceDate;

  switch (format) {
    case StatisticsFormat.WEEK: {
      const day = now.getUTCDay(); // 0 = domenica
      const diffToMonday = day === 0 ? -6 : 1 - day;

      const start = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate() + diffToMonday,
          0,
          0,
          0,
          0,
        ),
      );

      const end = new Date(
        Date.UTC(
          start.getUTCFullYear(),
          start.getUTCMonth(),
          start.getUTCDate() + 6,
          23,
          59,
          59,
          999,
        ),
      );

      return { start, end };
    }

    case StatisticsFormat.MONTH: {
      const start = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0),
      );

      const end = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth() + 1,
          0,
          23,
          59,
          59,
          999,
        ),
      );

      return { start, end };
    }

    case StatisticsFormat.YEAR: {
      const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0, 0));

      const end = new Date(
        Date.UTC(now.getUTCFullYear(), 11, 31, 23, 59, 59, 999),
      );

      return { start, end };
    }

    default:
      throw new Error("Formato non supportato");
  }
}

const SHIFT_UNIT: Record<StatisticsFormat, "week" | "month" | "year"> = {
  [StatisticsFormat.WEEK]: "week",
  [StatisticsFormat.MONTH]: "month",
  [StatisticsFormat.YEAR]: "year",
};

export function shiftReferenceDate(
  format: StatisticsFormat,
  referenceDate: Date,
  steps: number,
): Date {
  return dayjs(referenceDate).add(steps, SHIFT_UNIT[format]).toDate();
}

/**
 * Number of selectable periods of `format` between `since` and `until`
 * (inclusive), aligned to period boundaries (e.g. week start, month start).
 */
export function countAvailablePeriods(
  format: StatisticsFormat,
  since: Date,
  until: Date = new Date(),
): number {
  const sinceStart = buildRangeByFormat(format, since).start!;
  const untilStart = buildRangeByFormat(format, until).start!;

  return dayjs(untilStart).diff(dayjs(sinceStart), SHIFT_UNIT[format]) + 1;
}
