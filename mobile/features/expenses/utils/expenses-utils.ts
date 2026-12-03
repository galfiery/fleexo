import { LANGUAGE_KEY } from "@/features/languages/i18n";
import AsyncStorage from "@react-native-async-storage/async-storage";
import dayjs from "dayjs";
import { ExpenseBase } from "../dto/expenses.dto";

const LOCALE_MAP: Record<string, string> = {
  en: "en-EN",
  it: "it-IT",
  es: "es-ES",
  fr: "fr-FR",
  de: "de-DE",
};

/**
 * Raggruppa le spese per giorno, ordinate dalla più recente.
 * La chiave è nel formato "YYYY-MM-DD".
 */
export function groupExpensesByDate(expenses: ExpenseBase[]) {
  const unsorted = expenses.reduce(
    (groups: Record<string, ExpenseBase[]>, exp) => {
      const key = dayjs(exp.date).format("YYYY-MM-DD");
      if (!groups[key]) groups[key] = [];
      groups[key].push(exp);
      return groups;
    },
    {},
  );

  return Object.fromEntries(
    Object.entries(unsorted).sort(([a], [b]) => b.localeCompare(a)),
  );
}

/**
 * Ottiene la lingua salvata e la converte nel formato locale
 */
export const getResolvedLocale = async (): Promise<string> => {
  const lang = (await AsyncStorage.getItem(LANGUAGE_KEY)) || "en";
  return LOCALE_MAP[lang] || "en-EN";
};

/**
 * Converte una stringa di data in formato DD/MM/YYYY.
 */
export function formatDate(dateString: string) {
  return dayjs(dateString).format("DD/MM/YYYY");
}

export function calculateBalance(totalAmount: number, members: number): string {
  if (members === 0) return "0";

  const normalizedAmount = normalizeAmount(totalAmount);
  const amountCalculated = parseFloat(normalizedAmount || "0") / members;

  return formatAmount(amountCalculated);
}

export function formatAmount(amount: number): string {
  return amount.toLocaleString("it-IT", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function normalizeAmount(amount: number): string {
  return String(amount).replace(",", ".");
}
