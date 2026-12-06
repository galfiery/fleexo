import Button from "@/components/ui/Button";
import { useTheme } from "@/features/theme/useTheme";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import AuthCard from "../components/AuthCard";
import AuthHeader from "../components/AuthHeader";
import AuthInput from "../components/AuthInput";
import AuthScreenShell from "../components/AuthScreenShell";
import ForgotPasswordSuccess from "../components/ForgotPasswordSuccess";
import GLOW_BLOBS from "../constants/glowBlobs";
import { useForgotPassword } from "../hooks/useForgotPassword";
import { checkForm, EMAIL_PATTERN, forgotPasswordSchema } from "@fleexo/shared";

export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const { forgotPassword, isLoading, isSuccess, reset } = useForgotPassword();

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const validateEmail = () => {
    const { data } = checkForm(forgotPasswordSchema, { email });
    if (!data) {
      setError(t("pages.register.emailRequired"));
      return false;
    }
    // The server takes any address here, so that it never says which ones
    // have an account; checking the format saves waiting for a mail that
    // can't arrive.
    if (!EMAIL_PATTERN.test(data.email)) {
      setError(t("pages.register.emailInvalid"));
      return false;
    }
    return true;
  };

  const handleSubmit = () => {
    if (!validateEmail()) return;
    forgotPassword(email);
  };

  return (
    <AuthScreenShell
      glowBlobs={GLOW_BLOBS}
      topPaddingIOS={16}
      contentPaddingBottom={40}
      scrollFlexGrow
      containerStyle={styles.container}
    >
      <AuthHeader
        subtitle="pages.forgotPassword.subtitle"
        onBack={() => router.back()}
      />

      <AuthCard style={{ padding: 28 }}>
        {isSuccess ? (
          <ForgotPasswordSuccess email={email} onResend={reset} />
        ) : (
          <>
            <AuthInput
              label={t("pages.forgotPassword.email")}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (error) setError("");
              }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              error={error}
              editable={!isLoading}
            />

            <Button
              variant="primary"
              text={
                isLoading
                  ? t("pages.forgotPassword.sending")
                  : t("pages.forgotPassword.send")
              }
              fullWidth
              onPress={handleSubmit}
              disabled={isLoading}
              style={{ ...styles.submitButton, shadowColor: colors.primary }}
            />
          </>
        )}
      </AuthCard>
    </AuthScreenShell>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, justifyContent: "center" },
  submitButton: {
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 8,
  },
});
