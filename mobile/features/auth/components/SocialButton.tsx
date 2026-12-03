import { useTheme } from "@/features/theme/useTheme";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { AppleIcon, GoogleIcon } from "./SocialIcons";

interface SocialButtonProps {
  variant: "google" | "apple";
  label: string;
  onPress: () => void;
  loading?: boolean;
}

export default function SocialButton({
  variant,
  label,
  onPress,
  loading,
}: SocialButtonProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const isApple = variant === "apple";
  const Icon = isApple ? AppleIcon : GoogleIcon;

  return (
    <TouchableOpacity
      style={[
        styles.button,
        isApple ? styles.apple : styles.google,
        loading && styles.disabled,
      ]}
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.85}
    >
      <View style={styles.icon}>
        <Icon />
      </View>
      <Text
        style={[
          styles.text,
          { color: isApple ? "#ffffff" : colors.textPrimary },
        ]}
      >
        {loading ? t("common.loading") : label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 4,
    elevation: 2,
  },
  google: {
    backgroundColor: "#ffffff",
    borderColor: "rgba(139, 92, 246, 0.18)",
    shadowOpacity: 0.08,
  },
  apple: {
    backgroundColor: "#000000",
    borderColor: "#000000",
    shadowOpacity: 0.2,
  },
  disabled: { opacity: 0.6 },
  icon: {
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  text: { fontSize: 15, fontWeight: "600", letterSpacing: 0.1 },
});
