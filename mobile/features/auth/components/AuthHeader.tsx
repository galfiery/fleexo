import IconButton from "@/components/ui/IconButton";
import { useTheme } from "@/features/theme/useTheme";
import { ArrowLeft } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet, Text, View } from "react-native";

interface AuthHeaderProps {
  subtitle?: string;
  onBack?: () => void;
}

export default function AuthHeader({
  subtitle = "pages.login.subtitle",
  onBack,
}: AuthHeaderProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <>
      {onBack && (
        <View style={styles.header}>
          <IconButton
            onPress={onBack}
            style={[styles.backButton, { backgroundColor: colors.glassBg }]}
            icon={<ArrowLeft size={22} color={colors.primaryMuted} />}
          />
        </View>
      )}

      <View style={styles.logoSection}>
        <Image
          source={require("../../../assets/images/fleexo-logo-official-1.png")}
          style={styles.logo}
        />
        <Text style={styles.subtitle}>{t(subtitle)}</Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  header: { paddingBottom: 10 },
  logo: { width: 140, height: 44, resizeMode: "contain" },
  logoSection: { alignItems: "center", marginBottom: 28, marginTop: 20 },
  subtitle: {
    fontSize: 15,
    color: "rgba(80, 60, 120, 0.65)",
    fontWeight: "500",
    marginTop: 10,
    textAlign: "center",
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(139, 92, 246, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
});
