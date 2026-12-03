import Button from "@/components/ui/Button";
import { Filter, FilterChips } from "@/components/ui/FilterChips";
import { buildRangeByFormat } from "@/features/expenses-overview/helpers/expenses-overview.helper";
import { ExportFileType } from "@/features/expenses-overview/hooks/useExpensesOverviewQuery";
import {
  StatisticsFormat,
  StatisticsRangeFilter,
} from "@/features/expenses/dto/expense-overview.dto";
import { useWallet } from "@/features/wallets/hooks/useWallet";
import { useTheme } from "@/features/theme/useTheme";
import { useRequirePremium } from "@/features/subscription/hooks/useRequirePremium";
import { Download, Wallet } from "lucide-react-native";
import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";

const EXPORT_FORMATS: { label: string; value: ExportFileType }[] = [
  { label: "CSV", value: "csv" },
  { label: "PDF", value: "pdf" },
];

// Each period covers the current week/month/year (matching the ranges the
// overview screen itself filters by), instead of a null range that the API
// treats as "no filter, return everything".
const buildPeriodFilters = (): StatisticsRangeFilter[] => [
  {
    ...buildRangeByFormat(StatisticsFormat.WEEK),
    format: StatisticsFormat.WEEK,
  },
  {
    ...buildRangeByFormat(StatisticsFormat.MONTH),
    format: StatisticsFormat.MONTH,
  },
  {
    ...buildRangeByFormat(StatisticsFormat.YEAR),
    format: StatisticsFormat.YEAR,
  },
];

const DEFAULT_FILE_TYPE: ExportFileType = "csv";

interface DownloadAnalyticsFormProps {
  onDownload: (
    walletId: string,
    period: StatisticsRangeFilter,
    fileType: ExportFileType,
  ) => void;
}

export default function DownloadAnalyticsForm({
  onDownload,
}: DownloadAnalyticsFormProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { selectedWallet } = useWallet();
  const { requirePremium } = useRequirePremium();

  const periodFilters = useMemo(buildPeriodFilters, []);
  const defaultPeriod = useMemo(
    () => periodFilters.find((p) => p.format === StatisticsFormat.MONTH)!,
    [periodFilters],
  );

  const periodChipFilters: Filter<StatisticsFormat>[] = useMemo(
    () =>
      periodFilters.map((p) => ({
        id: p.format,
        label:
          t(`pages.expenses.filters.${p.format.toLowerCase()}`) ?? p.format,
        value: p.format,
      })),
    [periodFilters, t],
  );

  const fileTypeChipFilters: Filter<ExportFileType>[] = useMemo(
    () =>
      EXPORT_FORMATS.map((f) => ({
        id: f.value,
        label: f.label,
        value: f.value,
      })),
    [],
  );

  const walletId = selectedWallet?.id ?? "";
  const [period, setPeriod] = useState<StatisticsRangeFilter>(defaultPeriod);
  const [fileType, setFileType] = useState<ExportFileType>(DEFAULT_FILE_TYPE);
  /**
   * Handlers
   */
  const handlePeriodChange = useCallback(
    async (format: StatisticsFormat) => {
      // Non-Premium downloads are limited to monthly reports — mirrors the
      // backend check in ExpensesOverviewService.downloadStatistics.
      if (format !== StatisticsFormat.MONTH && !requirePremium()) return;

      const selected = periodFilters.find((p) => p.format === format);
      if (selected) setPeriod(selected);
    },
    [periodFilters, requirePremium],
  );

  const handleFileTypeChange = useCallback(
    async (fileType: ExportFileType) => {
      // Non-Premium downloads are limited to CSV — mirrors the backend
      // check in ExpensesOverviewService.downloadStatistics.
      if (fileType !== "csv" && !requirePremium()) return;

      setFileType(fileType);
    },
    [requirePremium],
  );

  const handleDownload = useCallback(() => {
    if (!walletId) return;
    onDownload(walletId, period, fileType);
  }, [walletId, period, fileType, onDownload]);

  return (
    <View style={styles.wrapper}>
      <View style={styles.illustrationContainer}>
        <View
          style={[
            styles.illustrationBackground,
            { backgroundColor: "rgba(139, 92, 246, 0.12)" },
          ]}
        >
          <Image
            source={require("../../../assets/illustrations/ill-chart-1.png")}
            style={styles.illustration}
          />
        </View>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
      >
        {/* WALLET */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
            {t("forms.downloadAnalytics.wallet")}
          </Text>
          <View
            style={[
              styles.walletNotice,
              {
                borderColor: colors.borderCard,
                backgroundColor: colors.glassBg,
              },
            ]}
          >
            <Wallet size={18} color={colors.primaryMuted} />
            <Text
              style={[styles.walletNoticeText, { color: colors.textSecondary }]}
            >
              {t("forms.downloadAnalytics.walletNotice", {
                wallet: selectedWallet?.title ?? "",
              })}
            </Text>
          </View>
        </View>

        {/* PERIOD */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
            {t("forms.downloadAnalytics.period")}
          </Text>
          <FilterChips
            filters={periodChipFilters}
            activeFilter={period.format}
            onFilterChange={handlePeriodChange}
          />
        </View>

        {/* FILE TYPE */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
            {t("forms.downloadAnalytics.fileType")}
          </Text>
          <FilterChips
            filters={fileTypeChipFilters}
            activeFilter={fileType}
            onFilterChange={handleFileTypeChange}
          />
        </View>

        {/* ACTION */}
        <View style={styles.buttonsContainer}>
          <Button
            variant="primary"
            icon={<Download size={20} color="#ffffff" />}
            text={t("forms.downloadAnalytics.download") || "Scarica"}
            fullWidth
            onPress={handleDownload}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: "transparent",
  },
  container: { flex: 1, backgroundColor: "transparent" },
  contentContainer: { paddingHorizontal: 24, paddingVertical: 16 },
  fieldGroup: { marginBottom: 16 },
  buttonsContainer: { marginTop: 24, gap: 10 },
  illustrationContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
  },
  illustrationBackground: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  illustration: {
    width: 60,
    height: 60,
    resizeMode: "contain",
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 8,
    marginLeft: 2,
  },
  walletNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  walletNoticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});
