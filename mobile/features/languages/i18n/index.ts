import de from "@/features/languages/locales/de";
import es from "@/features/languages/locales/es";
import fr from "@/features/languages/locales/fr";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Localization from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "../locales/en";
import it from "../locales/it";

export const LANGUAGE_KEY = "@fleexo:language";

const resources = {
  it: { translation: it },
  en: { translation: en },
  es: { translation: es },
  fr: { translation: fr },
  de: { translation: de },
};

const getDeviceLanguage = () => {
  try {
    const locales = Localization.getLocales();
    if (locales.length > 0) {
      const code = locales[0].languageCode;
      if (code && resources[code as keyof typeof resources]) {
        return code;
      }
    }
  } catch (error) {}
  return "en";
};

const getInitialLanguage = async () => {
  try {
    const saved = await AsyncStorage.getItem(LANGUAGE_KEY);
    return saved || getDeviceLanguage();
  } catch {
    return getDeviceLanguage();
  }
};

let initialized = false;

export const initI18n = async () => {
  if (initialized) return i18n;

  const initialLanguage = await getInitialLanguage();

  await i18n.use(initReactI18next).init({
    resources,
    lng: initialLanguage,
    fallbackLng: "it",
    interpolation: {
      escapeValue: false,
    },
    compatibilityJSON: "v4",
  });

  initialized = true;

  return i18n;
};

export const changeLanguage = async (language: string) => {
  if (!language || !resources[language as keyof typeof resources]) return;

  await i18n.changeLanguage(language);
  await AsyncStorage.setItem(LANGUAGE_KEY, language);
};

export const getCurrentLanguage = () => i18n.language;

export default i18n;
