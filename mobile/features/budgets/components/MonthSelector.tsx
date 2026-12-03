import IconButton from "@/components/ui/IconButton";
import { useTheme } from "@/features/theme/useTheme";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";

interface MonthSelectorProps {
  month: number; // 0-based
  year: number;
  onPrev: () => void;
  onNext: () => void;
}

export const MonthSelector = ({
  month,
  year,
  onPrev,
  onNext,
}: MonthSelectorProps) => {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const MONTH_KEYS = [
    "january",
    "february",
    "march",
    "april",
    "may",
    "june",
    "july",
    "august",
    "september",
    "october",
    "november",
    "december",
  ];

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.glassBg, borderColor: colors.border },
      ]}
    >
      <IconButton
        onPress={onPrev}
        style={styles.arrow}
        backgroundColor={colors.headerActionBg}
        activeOpacity={0.7}
        icon={<ChevronLeft size={20} color={colors.primary} />}
      />

      <View style={styles.labelContainer}>
        <Text style={[styles.monthLabel, { color: colors.textPrimary }]}>
          {t(`pages.expenses.months.${MONTH_KEYS[month]}`)}
        </Text>
        <Text style={[styles.yearLabel, { color: colors.primary }]}>
          {year}
        </Text>
      </View>

      <IconButton
        onPress={onNext}
        style={styles.arrow}
        backgroundColor={colors.headerActionBg}
        activeOpacity={0.7}
        icon={<ChevronRight size={20} color={colors.primary} />}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  arrow: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  labelContainer: {
    alignItems: "center",
    gap: 2,
  },
  monthLabel: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  yearLabel: {
    fontSize: 12,
    fontWeight: "500",
    opacity: 0.7,
  },
});
