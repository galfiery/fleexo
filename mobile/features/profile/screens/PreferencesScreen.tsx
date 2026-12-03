import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import GlassCard from "@/components/ui/GlassCard";
import { useCurrencies } from "@/features/currencies/hooks/useCurrencies";
import { useLanguage } from "@/features/languages/context/LanguageContext";
import { useUpdateUserSettings } from "@/features/settings/hooks/useUpdateUserSettings";
import { useUserSettings } from "@/features/settings/hooks/useUserSettings";
import { useTheme } from "@/features/theme/useTheme";
import { Check, Coins, Languages } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ProfileScreenLayout from "../components/ProfileScreenLayout";

/* =======================
   Screen
======================= */

export default function PreferencesScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const { language, setLanguage, isReady } = useLanguage();
  const { currencies } = useCurrencies();
  const { userSettings, reload } = useUserSettings();
  const { updateUserSettings, loading: updating } = useUpdateUserSettings();
  const insets = useSafeAreaInsets();

  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState({
    language,
    currencyId: "",
  });

  useEffect(() => {
    if (userSettings && isReady) {
      setFormData({
        language,
        currencyId: userSettings.currencyId,
      });
    }
  }, [userSettings, language, isReady]);

  const handleSave = async () => {
    await updateUserSettings({
      currencyId: formData.currencyId,
    });

    if (formData.language !== language) {
      setLanguage(formData.language);
    }

    await reload();
    setIsEditing(false);
  };

  if (!isReady) {
    return <View style={styles.center} />;
  }

  return (
    <ProfileScreenLayout
      title={t("pages.profile.menu.preferences")}
      isEditing={isEditing}
      onEditing={() => setIsEditing(!isEditing)}
      avoidKeyboard
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: insets.bottom + 32 },
      ]}
    >
      {/* Preferences */}
      <View style={styles.sectionContainer}>
        <GlassCard style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.primaryMuted }]}>
            {t("pages.profile.preferences.preferences") || "Preferenze"}
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.primaryMuted }]}>
              {t("pages.profile.preferences.language") || "Lingua"}
            </Text>
            <SelectField
              placeholder="Seleziona una lingua"
              icon={<Languages size={20} color={colors.primaryMuted} />}
              value={formData.language}
              options={[
                { value: "it", label: "Italiano" },
                { value: "en", label: "English" },
                { value: "es", label: "Español" },
                { value: "fr", label: "Français" },
                { value: "de", label: "Deutsch" },
              ]}
              onChange={(value) =>
                setFormData({ ...formData, language: value })
              }
              disabled={!isEditing}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.primaryMuted }]}>
              {t("pages.profile.preferences.currency") || "Valuta"}
            </Text>
            <SelectField
              placeholder="Seleziona una valuta"
              icon={<Coins size={20} color={colors.primaryMuted} />}
              value={formData.currencyId}
              options={currencies.map((c) => ({
                value: c.id,
                label: `${c.code} - ${c.description}`,
              }))}
              onChange={(value) =>
                setFormData({ ...formData, currencyId: value })
              }
              disabled={!isEditing}
              searchable
            />
          </View>
        </GlassCard>
      </View>

      {isEditing && (
        <View style={styles.buttonsContainer}>
          <Button
            variant="primary"
            icon={<Check size={20} color="#ffffff" />}
            text={updating ? t("common.loading") : t("common.save")}
            onPress={handleSave}
            disabled={updating}
            fullWidth
          />
        </View>
      )}
    </ProfileScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 8,
  },
  sectionContainer: {
    marginHorizontal: 20,
    marginVertical: 10,
  },
  card: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 16,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  buttonsContainer: {
    marginTop: 8,
    marginHorizontal: 20,
    gap: 12,
  },
  center: {
    flex: 1,
  },
});
