import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";

import { Filter, FilterChips } from "@/components/ui/FilterChips";
import { RecurrenceFrequency } from "../dto/recurring-transaction.dto";

export type RecurrenceValue = RecurrenceFrequency | "none";

interface RecurrenceSelectorProps {
  value: RecurrenceValue;
  onChange: (value: RecurrenceValue) => void;
  disabled?: boolean;
  /** Rendered at the end of the label row (e.g. the active/paused status
   * chip + info button when this is showing an existing recurring
   * transaction read-only). Stays at full opacity even when `disabled`,
   * unlike the label/chips below it. */
  headerRight?: React.ReactNode;
}

export default function RecurrenceSelector({
  value,
  onChange,
  disabled = false,
  headerRight,
}: RecurrenceSelectorProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const filters: Filter<RecurrenceValue>[] = [
    { id: "none", label: t("forms.recurrence.none"), value: "none" },
    { id: "daily", label: t("forms.recurrence.daily"), value: "daily" },
    { id: "weekly", label: t("forms.recurrence.weekly"), value: "weekly" },
    { id: "monthly", label: t("forms.recurrence.monthly"), value: "monthly" },
  ];

  return (
    <View>
      <View style={styles.labelRow}>
        <Text
          style={[
            styles.label,
            { color: colors.textPrimary },
            disabled && styles.disabled,
          ]}
        >
          {t("forms.recurrence.label")}
        </Text>
        {headerRight}
      </View>
      <View style={disabled && styles.disabled}>
        <FilterChips
          filters={filters}
          activeFilter={value}
          onFilterChange={disabled ? () => {} : onChange}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginLeft: 2,
  },
  disabled: {
    opacity: 0.5,
  },
});
