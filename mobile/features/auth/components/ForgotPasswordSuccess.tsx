import { useTheme } from "@/features/theme/useTheme";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";

interface ForgotPasswordSuccessProps {
  email: string;
  onResend: () => void;
}

const STEPS = [
  "pages.forgotPassword.step1",
  "pages.forgotPassword.step2",
  "pages.forgotPassword.step3",
] as const;

export default function ForgotPasswordSuccess({
  email,
  onResend,
}: ForgotPasswordSuccessProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>✉️</Text>
      </View>

      <Text style={[styles.title, { color: colors.textPrimary }]}>
        {t("pages.forgotPassword.successTitle")}
      </Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {t("pages.forgotPassword.successMessage")}{" "}
        <Text style={[styles.email, { color: colors.primary }]}>{email}</Text>
      </Text>

      <View style={styles.instructions}>
        <Text style={[styles.instructionsTitle, { color: colors.textPrimary }]}>
          {t("pages.forgotPassword.nextSteps")}
        </Text>
        {STEPS.map((key, i) => (
          <View key={key} style={styles.step}>
            <Text
              style={[styles.stepNumber, { backgroundColor: colors.primary }]}
            >
              {i + 1}
            </Text>
            <Text style={[styles.stepText, { color: colors.textSecondary }]}>
              {t(key)}
            </Text>
          </View>
        ))}
      </View>

      <Text style={[styles.resendText, { color: colors.textSecondary }]}>
        {t("pages.forgotPassword.noEmail")}{" "}
        <Text
          style={[styles.link, { color: colors.primary }]}
          onPress={onResend}
        >
          {t("pages.forgotPassword.resend")}
        </Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center" },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(139, 92, 246, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  icon: { fontSize: 38 },
  title: { fontSize: 14, fontWeight: "700" },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24,
  },
  email: { fontWeight: "700" },
  instructions: {
    width: "100%",
    backgroundColor: "rgba(139, 92, 246, 0.07)",
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(139, 92, 246, 0.12)",
  },
  instructionsTitle: { fontSize: 13, fontWeight: "700", marginBottom: 12 },
  step: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    overflow: "hidden",
    color: "white",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
    lineHeight: 24,
    marginRight: 10,
  },
  stepText: { flex: 1, fontSize: 13 },
  resendText: { fontSize: 13, textAlign: "center", marginBottom: 16 },
  link: { fontWeight: "700", textDecorationLine: "underline" },
});
