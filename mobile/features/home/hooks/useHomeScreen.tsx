import { useFocusEffect } from "expo-router";
import React, { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppModal } from "@/components/modals/context/AppModalContext";
import { ExpensesList } from "@/features/expenses/components/ExpensesList";
import DownloadAnalyticsForm from "@/features/expenses/forms/DownloadAnalyticsForm";
import { useExpenseModal } from "@/features/expenses/hooks/useExpenseModal";

import { useAuthStore } from "@/features/auth/hooks/useAuthStore";

import {
  ExportFileType,
  useDownloadOverviewMutation,
  useOverviewQuery,
} from "@/features/expenses-overview/hooks/useExpensesOverviewQuery";
import { usePeriodSelector } from "@/features/expenses-overview/hooks/usePeriodSelector";
import {
  ExpenseCategoryStatistics,
  StatisticsRangeFilter,
} from "@/features/expenses/dto/expense-overview.dto";
import { ExpenseBase } from "@/features/expenses/dto/expenses.dto";
import { getCategoryLabel } from "@/features/expenses/utils/category-label";
import { groupExpensesByDate } from "@/features/expenses/utils/expenses-utils";
import { useLanguage } from "@/features/languages/context/LanguageContext";
import { useWallet } from "@/features/wallets/hooks/useWallet";

function CategoryExpensesModalContent({
  groupedExpenses,
  t,
  currency,
  onExpensePress,
}: {
  groupedExpenses: Record<string, ExpenseBase[]>;
  t: ReturnType<typeof useTranslation>["t"];
  currency?: string;
  onExpensePress: (expense: ExpenseBase) => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingBottom: insets.bottom + 16,
      }}
    >
      <ExpensesList
        groupedExpenses={groupedExpenses}
        t={t}
        currency={currency}
        onExpensePress={onExpensePress}
      />
    </ScrollView>
  );
}

export function useHomeScreen() {
  const { t, i18n } = useTranslation();
  const { open } = useAppModal();
  const loggedUser = useAuthStore((state) => state.user);
  const { language } = useLanguage();
  const { selectedWallet } = useWallet();
  const { openExpense } = useExpenseModal();

  const {
    format,
    steps,
    setFormat,
    setSteps,
    isAllPeriods,
    setAllPeriods,
    range,
    periodOptions,
    reset,
  } = usePeriodSelector(
    loggedUser?.createdAt ? new Date(loggedUser.createdAt) : null,
    i18n.language,
    t,
  );

  useFocusEffect(
    useCallback(() => {
      reset();
    }, [reset]),
  );

  const { data: overview = null, isLoading: loadingOverview } =
    useOverviewQuery(selectedWallet?.id, range);

  const downloadMutation = useDownloadOverviewMutation();

  const handleDownloadPress = useCallback(() => {
    const wrappedDownload = async (
      walletId: string,
      period: StatisticsRangeFilter,
      fileType: ExportFileType,
    ) => {
      await downloadMutation.mutateAsync({
        walletId,
        period,
        fileType,
        language,
      });
    };

    open(<DownloadAnalyticsForm onDownload={wrappedDownload} />, {
      title: t("forms.downloadAnalytics.title") || "Esporta dati",
    });
  }, [downloadMutation, open, t, language]);

  const hasNoExpenses =
    !!overview && overview.expenseCategories.length === 0 && !loadingOverview;

  const handleCategoryPress = useCallback(
    (category: ExpenseCategoryStatistics) => {
      const categoryExpenses = (overview?.expenses ?? []).filter(
        (exp) => exp.category?.id === category.id,
      );
      const grouped = groupExpensesByDate(categoryExpenses);
      const categoryLabel = getCategoryLabel(category, t);

      open(
        <CategoryExpensesModalContent
          groupedExpenses={grouped}
          t={t}
          currency={loggedUser?.currency?.symbol}
          onExpensePress={openExpense}
        />,
        { title: categoryLabel },
      );
    },
    [overview, t, loggedUser, open, openExpense],
  );

  return {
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
    handleDownloadPress,
    handleCategoryPress,
  };
}
