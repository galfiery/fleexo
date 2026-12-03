import {
  changeLanguage,
  getCurrentLanguage,
  initI18n,
  LANGUAGE_KEY,
} from "@/features/languages/i18n";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

interface LanguageContextType {
  language: string;
  setLanguage: (lang: string) => Promise<void>;
  isReady: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined,
);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState("en");
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const init = async () => {
      await initI18n();
      const lang = getCurrentLanguage();
      setLanguageState(lang);
      await AsyncStorage.setItem(LANGUAGE_KEY, lang);
      setIsReady(true);
    };
    init();
  }, []);

  const setLanguage = async (lang: string) => {
    await changeLanguage(lang);
    setLanguageState(lang);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, isReady }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
};
