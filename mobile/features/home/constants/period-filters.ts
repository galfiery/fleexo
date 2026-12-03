import {
  StatisticsFormat,
  StatisticsRangeFilter,
} from "@/features/expenses/dto/expense-overview.dto";

export const PERIOD_FILTERS: StatisticsRangeFilter[] = [
  { start: null, end: null, format: StatisticsFormat.WEEK },
  { start: null, end: null, format: StatisticsFormat.MONTH },
  { start: null, end: null, format: StatisticsFormat.YEAR },
];

export const DEFAULT_PERIOD = PERIOD_FILTERS.find(
  (p) => p.format === StatisticsFormat.MONTH,
)!;
