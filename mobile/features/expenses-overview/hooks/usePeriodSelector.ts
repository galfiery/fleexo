import { useCallback, useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import "dayjs/locale/de";
import "dayjs/locale/en";
import "dayjs/locale/es";
import "dayjs/locale/fr";
import "dayjs/locale/it";
import { TFunction } from "i18next";
import { SelectOption } from "@/components/ui/SelectField";
import {
  StatisticsFormat,
  StatisticsRangeFilter,
} from "@/features/expenses/dto/expense-overview.dto";
import { useRequirePremium } from "@/features/subscription/hooks/useRequirePremium";
import {
  buildRangeByFormat,
  countAvailablePeriods,
  shiftReferenceDate,
} from "../helpers/expenses-overview.helper";

// Upper bound on how far back the period dropdown can scroll, even for
// long-lived accounts, so the list stays short enough to browse.
const MAX_PERIOD_OPTIONS: Record<StatisticsFormat, number> = {
  [StatisticsFormat.WEEK]: 12,
  [StatisticsFormat.MONTH]: 12,
  [StatisticsFormat.YEAR]: 6,
};

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function getPeriodLabel(
  format: StatisticsFormat,
  steps: number,
  lang: string,
  t: TFunction,
): string {
  if (steps === 0) {
    return t(`common.periods.current${capitalize(format)}`);
  }

  const reference = shiftReferenceDate(format, new Date(), -steps);
  const { start, end } = buildRangeByFormat(format, reference);
  // dayjs' .locale() acts as a getter (returning a string, not a Dayjs
  // instance) when passed a falsy value, so a not-yet-ready i18n language
  // must never reach it directly.
  const safeLang = lang || "en";
  const startDate = dayjs(start).locale(safeLang);
  const endDate = dayjs(end).locale(safeLang);

  switch (format) {
    case StatisticsFormat.WEEK:
      return startDate.isSame(endDate, "month")
        ? `${startDate.format("D")} – ${endDate.format("D MMM YYYY")}`
        : `${startDate.format("D MMM")} – ${endDate.format("D MMM YYYY")}`;
    case StatisticsFormat.YEAR:
      return startDate.format("YYYY");
    case StatisticsFormat.MONTH:
    default:
      return capitalize(startDate.format("MMMM YYYY"));
  }
}

/**
 * Owns the "format + specific period" selection (week/month/year, and which
 * one) shared by every component that needs to be filterable together.
 */
export function usePeriodSelector(
  createdAt: Date | null | undefined,
  lang: string,
  t: TFunction,
) {
  const { requirePremium } = useRequirePremium();
  const [format, setFormatState] = useState<StatisticsFormat>(
    StatisticsFormat.MONTH,
  );
  const [steps, setStepsState] = useState(0);
  const [isAllPeriods, setIsAllPeriods] = useState(false);

  const range: StatisticsRangeFilter = useMemo(() => {
    if (isAllPeriods) {
      // "All" always compares months, regardless of the last selected format.
      return { start: null, end: null, format: StatisticsFormat.MONTH };
    }

    const reference = shiftReferenceDate(format, new Date(), -steps);
    return { ...buildRangeByFormat(format, reference), format };
  }, [format, steps, isAllPeriods]);

  // Only offer periods since the account was created, capped so the
  // dropdown never grows unreasonably long for old accounts.
  const periodCount = useMemo(() => {
    const cap = MAX_PERIOD_OPTIONS[format];
    if (!createdAt) return cap;

    return Math.min(Math.max(countAvailablePeriods(format, createdAt), 1), cap);
  }, [format, createdAt]);

  const periodOptions: SelectOption<number>[] = useMemo(
    () =>
      Array.from({ length: periodCount }, (_, i) => ({
        label: getPeriodLabel(format, i, lang, t),
        value: i,
      })),
    [format, periodCount, lang, t],
  );

  useEffect(() => {
    setStepsState((prev) => Math.min(prev, periodCount - 1));
  }, [periodCount]);

  // "This Week" / "This Month" / "This Year" (steps === 0, whichever
  // format is active) are free. Browsing to any other period — last
  // week, three months ago, etc. — is Premium.
  const setSteps = useCallback(
    (nextSteps: number) => {
      if (nextSteps !== 0 && !requirePremium()) return;
      setStepsState(nextSteps);
    },
    [requirePremium],
  );

  const setFormat = useCallback((nextFormat: StatisticsFormat) => {
    setFormatState(nextFormat);
    setStepsState(0);
    setIsAllPeriods(false);
  }, []);

  // "All Time" is Premium too.
  const setAllPeriods = useCallback(() => {
    if (!requirePremium()) return;
    setFormatState(StatisticsFormat.MONTH);
    setIsAllPeriods(true);
  }, [requirePremium]);

  const reset = useCallback(() => {
    setFormatState(StatisticsFormat.MONTH);
    setStepsState(0);
    setIsAllPeriods(false);
  }, []);

  return {
    format,
    steps,
    setFormat,
    setSteps,
    isAllPeriods,
    setAllPeriods,
    range,
    periodOptions,
    reset,
  };
}
