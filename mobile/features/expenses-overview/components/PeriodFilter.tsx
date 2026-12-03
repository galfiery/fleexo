import { FilterChips } from "@/components/ui/FilterChips";
import SelectField, { SelectOption } from "@/components/ui/SelectField";
import { StatisticsFormat } from "@/features/expenses/dto/expense-overview.dto";
import { PERIOD_FILTERS } from "@/features/home/constants/period-filters";
import { useTheme } from "@/features/theme/useTheme";
import { Translate } from "@/types/i18n";
import { Calendar } from "lucide-react-native";
import React from "react";

type PeriodFilterValue = StatisticsFormat | "all";

type Props = {
  t: Translate;
  format: StatisticsFormat;
  steps: number;
  setFormat: (format: StatisticsFormat) => void;
  setSteps: (steps: number) => void;
  isAllPeriods: boolean;
  setAllPeriods: () => void;
  periodOptions: SelectOption<number>[];
};

/** Period chips plus the period picker. Spacing is left to the parent's gap. */
export function PeriodFilter({
  t,
  format,
  steps,
  setFormat,
  setSteps,
  isAllPeriods,
  setAllPeriods,
  periodOptions,
}: Props) {
  const { colors } = useTheme();

  return (
    <>
      <FilterChips<PeriodFilterValue>
        filters={[
          { id: "all", label: t("common.all"), value: "all" },
          ...PERIOD_FILTERS.map((filter) => ({
            id: filter.format,
            label: t(`common.periods.${filter.format}`),
            value: filter.format,
          })),
        ]}
        activeFilter={isAllPeriods ? "all" : format}
        onFilterChange={(value) =>
          value === "all" ? setAllPeriods() : setFormat(value)
        }
      />

      {!isAllPeriods && (
        <SelectField
          icon={<Calendar size={20} color={colors.primaryMuted} />}
          placeholder={t("common.selectDate")}
          value={steps}
          options={periodOptions}
          onChange={setSteps}
        />
      )}
    </>
  );
}
