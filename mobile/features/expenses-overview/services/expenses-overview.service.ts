import {
  ExpensesStatisticsOverview,
  StatisticsRangeFilter,
} from "@/features/expenses/dto/expense-overview.dto";
import { api } from "@/services/api";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { t } from "i18next";
import { Alert } from "react-native";

class ExpensesOverviewService {
  async getExpensesOverview(range: StatisticsRangeFilter, walletId: string) {
    const response = await api.get<ExpensesStatisticsOverview>(
      "/expenses-overview",
      {
        params: {
          start: range.start?.toISOString() ?? null,
          end: range.end?.toISOString() ?? null,
          format: range.format,
          walletId,
        },
      },
    );
    return response.data;
  }

  async downloadExpenses(
    walletId: string,
    period: StatisticsRangeFilter,
    fileType: "csv" | "pdf",
    lang: string = "en",
  ) {
    try {
      const { start, end, format } = period;

      const response = await api.get("/expenses-overview/download", {
        params: {
          walletId,
          fileType,
          start: start?.toISOString() ?? null,
          end: end?.toISOString() ?? null,
          format,
          lang,
        },
        responseType: "arraybuffer",
      });

      const fileName = `expenses_statistics_${Date.now()}.${fileType}`;
      const file = new File(Paths.cache, fileName);

      await file.write(new Uint8Array(response.data));

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: fileType === "pdf" ? "application/pdf" : "text/csv",
          dialogTitle: `Salva file ${fileType.toUpperCase()}`,
          UTI:
            fileType === "pdf"
              ? "com.adobe.pdf"
              : "public.comma-separated-values-text",
        });
      } else {
        Alert.alert("Errore", "Condivisione non disponibile");
      }
    } catch (err: any) {
      console.error("Errore download:", err);
      Alert.alert(
        t("common.error", "Error"),
        `Impossibile scaricare il file ${fileType.toUpperCase()}`,
      );
    }
  }
}

export default new ExpensesOverviewService();
