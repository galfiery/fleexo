import Button from "@/components/ui/Button";
import { useTheme } from "@/features/theme/useTheme";
import { useCountdown } from "@/hooks/useCountdown";
import { useRouter } from "expo-router";
import { Mail } from "lucide-react-native";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AuthCard from "../components/AuthCard";
import AuthHeader from "../components/AuthHeader";
import AuthLinkRow from "../components/AuthLinkRow";
import AuthScreenShell from "../components/AuthScreenShell";
import CodeInput, { type CodeInputHandle } from "../components/CodeInput";
import GLOW_BLOBS from "../constants/glowBlobs";
import {
  CODE_LENGTH,
  RESEND_COOLDOWN_SECONDS,
} from "../constants/verification";
import { useSendVerificationEmail, useVerifyEmail } from "../hooks/useRegister";
import { useRegisterStore } from "../hooks/useRegisterStore";

const emptyCode = () => Array<string>(CODE_LENGTH).fill("");

export default function VerifyEmailScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { formData } = useRegisterStore();
  const { verifyEmail, isLoading } = useVerifyEmail();
  const { sendVerificationEmail, isLoading: isResending } =
    useSendVerificationEmail();
  const { secondsLeft, isRunning, restart } = useCountdown(
    RESEND_COOLDOWN_SECONDS,
  );

  const [code, setCode] = useState(emptyCode);
  const [error, setError] = useState("");
  const codeInputRef = useRef<CodeInputHandle>(null);

  const isComplete = code.join("").length === CODE_LENGTH;

  const handleCodeChange = (next: string[]) => {
    setCode(next);
    setError("");
  };

  const handleVerify = () => {
    if (!isComplete) {
      setError(t("pages.verifyEmail.errorIncomplete"));
      return;
    }
    verifyEmail({ token: code.join("") });
  };

  const handleResend = () => {
    if (isRunning || !formData) return;
    sendVerificationEmail(formData);
    restart();
    setCode(emptyCode());
    codeInputRef.current?.focus();
  };

  return (
    <AuthScreenShell
      glowBlobs={GLOW_BLOBS}
      topPaddingIOS={20}
      contentPaddingBottom={insets.bottom + 24}
      containerStyle={styles.container}
    >
      <AuthHeader onBack={() => router.back()} />

      <AuthCard style={{ marginBottom: 20 }}>
        <View style={styles.iconContainer}>
          <View style={styles.iconCircle}>
            <Mail size={28} color={colors.primary} />
          </View>
        </View>

        <Text style={styles.title}>{t("pages.verifyEmail.title")}</Text>
        <Text style={styles.subtitle}>
          {t("pages.verifyEmail.subtitle")}
          {"\n"}
          <Text style={[styles.emailText, { color: colors.primary }]}>
            {formData?.email}
          </Text>
        </Text>

        <CodeInput
          ref={codeInputRef}
          value={code}
          onChange={handleCodeChange}
          hasError={!!error}
        />

        {!!error && <Text style={styles.errorText}>{error}</Text>}

        <Text style={styles.expiryText}>{t("pages.verifyEmail.expiry")}</Text>

        <Button
          variant="primary"
          text={
            isLoading
              ? t("pages.verifyEmail.verifying")
              : t("pages.verifyEmail.verifyButton")
          }
          fullWidth
          onPress={handleVerify}
          disabled={isLoading || !isComplete}
          style={{ ...styles.verifyButton, shadowColor: colors.primary }}
        />

        <AuthLinkRow
          text={t("pages.verifyEmail.resendText")}
          linkText={
            isRunning
              ? t("pages.verifyEmail.resendCooldown", { seconds: secondsLeft })
              : t("pages.verifyEmail.resend")
          }
          onPress={handleResend}
          disabled={isRunning || isResending}
        />
      </AuthCard>
    </AuthScreenShell>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 24 },
  iconContainer: { alignItems: "center", marginBottom: 16 },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(124, 58, 237, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(124, 58, 237, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "rgba(60, 40, 100, 0.9)",
    textAlign: "center",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    color: "rgba(80, 60, 120, 0.6)",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 28,
  },
  emailText: { fontWeight: "700" },
  errorText: {
    fontSize: 12,
    color: "#ef4444",
    textAlign: "center",
    marginBottom: 8,
    fontWeight: "500",
  },
  expiryText: {
    fontSize: 12,
    color: "rgba(80, 60, 120, 0.5)",
    textAlign: "center",
    marginBottom: 20,
  },
  verifyButton: {
    marginBottom: 20,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 8,
  },
});
