import ScreenBackground from "@/components/ui/ScreenBackground";
import Header from "@/features/layout/components/Header";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { SelectOption } from "@/components/ui/SelectField";
import { UserDetail } from "@/features/auth/dto/user.dto";
import {
  ExpenseCategoryStatistics,
  ExpensesStatisticsOverview,
  StatisticsFormat,
} from "@/features/expenses/dto/expense-overview.dto";
import { Translate } from "@/types/i18n";
import { StatisticsOverview } from "../components/StatisticsOverview";

type Props = {
  t: Translate;
  loggedUser: UserDetail | null;
  overview: ExpensesStatisticsOverview | null;
  loadingOverview: boolean;
  format: StatisticsFormat;
  steps: number;
  setFormat: (format: StatisticsFormat) => void;
  setSteps: (steps: number) => void;
  isAllPeriods: boolean;
  setAllPeriods: () => void;
  periodOptions: SelectOption<number>[];
  hasNoExpenses: boolean;
  onDownloadPress: () => void;
  onCategoryPress?: (category: ExpenseCategoryStatistics) => void;
};

export function HomeView({
  t,
  loggedUser,
  overview,
  loadingOverview,
  format,
  steps,
  setFormat,
  setSteps,
  isAllPeriods,
  setAllPeriods,
  periodOptions,
  hasNoExpenses,
  onDownloadPress,
  onCategoryPress,
}: Props) {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.containerBg }]}>
      <ScreenBackground />

      <Header title={t("pages.home.title")} onDownloadPress={onDownloadPress} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <StatisticsOverview
          t={t}
          overview={overview}
          loadingOverview={loadingOverview}
          loggedUser={loggedUser}
          format={format}
          steps={steps}
          setFormat={setFormat}
          setSteps={setSteps}
          isAllPeriods={isAllPeriods}
          setAllPeriods={setAllPeriods}
          periodOptions={periodOptions}
          hasNoExpenses={hasNoExpenses}
          onCategoryPress={onCategoryPress}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
