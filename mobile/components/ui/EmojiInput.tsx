import { useTheme } from "@/features/theme/useTheme";
import EmojiPickerModal, {
  emojiData,
} from "@hiraku-ai/react-native-emoji-picker";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, TouchableOpacity } from "react-native";

const DEFAULT_EMOJI = "🍕";

interface EmojiInputProps {
  value: string;
  onChangeText: (text: string) => void;
  maxLength?: number;
  disabled?: boolean;
}

export default function EmojiInput({
  value,
  onChangeText,
  disabled,
}: EmojiInputProps) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const [open, setOpen] = useState(false);

  const handlePick = (emoji: string) => {
    onChangeText(emoji);
    setOpen(false);
  };

  return (
    <>
      <TouchableOpacity
        style={[
          styles.container,
          {
            backgroundColor: disabled ? colors.inputBgDisabled : colors.inputBg,
            borderColor: disabled
              ? colors.inputBorderDisabled
              : colors.inputBorder,
          },
          disabled && styles.containerDisabled,
        ]}
        onPress={() => !disabled && setOpen(true)}
        activeOpacity={disabled ? 1 : 0.7}
      >
        <Text style={styles.emoji}>{value || DEFAULT_EMOJI}</Text>
      </TouchableOpacity>

      <EmojiPickerModal
        visible={open}
        onClose={() => setOpen(false)}
        onEmojiSelect={handlePick}
        emojis={emojiData}
        darkMode={isDark}
        theme={{
          colors: {
            modalBackground: colors.dropdownBg,
            background: "transparent",
            headerBackground: "transparent",
            tabBackground: "transparent",
            emojiButtonBackground: "transparent",
            tabActiveBackground: colors.selectOptionSelectedBg,
            headerTitle: colors.textPrimary,
            categoryTitle: colors.textSecondary,
            headerBorder: colors.border,
            tabsBorder: colors.border,
            categoryDivider: colors.border,
            accent: colors.primary,
            icon: colors.textMuted,
            iconActive: colors.primary,
            closeIcon: colors.primaryMuted,
          },
        }}
        // The bundled emoji names are English-only, so search is left off.
        showSearchBar={false}
        modalTitle={t("common.emojiPicker.title")}
        categoryNameMap={{
          "Recently Used": t("common.emojiPicker.recent"),
          "Smileys & Emotion": t("common.emojiPicker.smileys"),
          "People & Body": t("common.emojiPicker.people"),
          "Animals & Nature": t("common.emojiPicker.nature"),
          "Food & Drink": t("common.emojiPicker.food"),
          "Travel & Places": t("common.emojiPicker.travel"),
          Activities: t("common.emojiPicker.activities"),
          Objects: t("common.emojiPicker.objects"),
          Symbols: t("common.emojiPicker.symbols"),
          Flags: t("common.emojiPicker.flags"),
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 50,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1.5,
  },
  containerDisabled: {
    opacity: 0.6,
  },
  emoji: {
    fontSize: 24,
  },
});
