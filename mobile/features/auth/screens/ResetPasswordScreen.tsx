import Button from "@/components/ui/Button";
import { useTheme } from "@/features/theme/useTheme";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AuthCard from "../components/AuthCard";
import AuthHeader from "../components/AuthHeader";
import AuthInput from "../components/AuthInput";
import AuthLinkRow from "../components/AuthLinkRow";
import AuthScreenShell from "../components/AuthScreenShell";
import { useResetPassword } from "../hooks/useResetPassword";
import { checkForm, resetPasswordSchema } from "@fleexo/shared";
import { formErrors } from "@/utils/formErrors";
import { confirmPasswordError } from "../utils/authValidation";

const PASSWORD_MESSAGES = {
  newPassword: {
    required: "forms.password.validation.newRequired",
    tooShort: "forms.password.validation.minLength",
  },
};

const CONFIRM_MESSAGES = {
  required: "forms.password.validation.confirmRequired",
  mismatch: "forms.password.validation.mismatch",
} as const;

interface ResetPasswordScreenProps {
  token: string;
}

export default function ResetPasswordScreen({
  token,
}: ResetPasswordScreenProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { resetPassword, isLoading, errorKey } = useResetPassword();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<{
    newPassword?: string;
    confirmPassword?: string;
  }>({});

  const validateForm = () => {
    // Only the password is the user's to fix: a bad token is answered by the
    // server with the "link expired" message.
    const { issues } = checkForm(resetPasswordSchema, { token, newPassword });
    const confirm = confirmPasswordError(newPassword, confirmPassword);
    setErrors({
      newPassword: formErrors(issues, t, PASSWORD_MESSAGES).newPassword,
      confirmPassword: confirm && t(CONFIRM_MESSAGES[confirm]),
    });
    return !issues.newPassword && !confirm;
  };

  const handleSubmit = () => {
    if (!validateForm()) return;
    resetPassword({ token, newPassword });
  };

  return (
    <AuthScreenShell
      topPaddingIOS={20}
      contentPaddingBottom={insets.bottom + 24}
      containerStyle={styles.container}
    >
      <AuthHeader
        subtitle={"pages.resetPassword.subtitle"}
        onBack={() => router.replace("/(auth)/login")}
      />

      <AuthCard style={{ marginBottom: 20 }}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
          {t("pages.resetPassword.title")}
        </Text>
        <AuthInput
          label={t("forms.password.newPlaceholder")}
          password
          value={newPassword}
          onChangeText={(v) => {
            setNewPassword(v);
            if (errors.newPassword)
              setErrors({ ...errors, newPassword: undefined });
          }}
          error={errors.newPassword}
          editable={!isLoading}
        />

        <AuthInput
          label={t("forms.password.confirmPlaceholder")}
          password
          value={confirmPassword}
          onChangeText={(v) => {
            setConfirmPassword(v);
            if (errors.confirmPassword)
              setErrors({ ...errors, confirmPassword: undefined });
          }}
          error={errors.confirmPassword}
          editable={!isLoading}
        />

        {errorKey && (
          <View style={styles.errorBox}>
            <Text style={styles.errorBoxText}>{t(errorKey)}</Text>
          </View>
        )}

        <Button
          variant="primary"
          text={isLoading ? t("common.loading") : t("forms.password.save")}
          fullWidth
          onPress={handleSubmit}
          disabled={isLoading}
          style={{ ...styles.submitButton, shadowColor: colors.primary }}
        />

        <AuthLinkRow
          text={t("pages.resetPassword.backToLogin")}
          linkText={t("pages.resetPassword.login")}
          onPress={() => router.replace("/(auth)/login")}
        />
      </AuthCard>
    </AuthScreenShell>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 24 },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 24,
  },
  errorBox: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
  },
  errorBoxText: { color: "#ef4444", fontSize: 13, fontWeight: "500" },
  submitButton: {
    marginTop: 8,
    marginBottom: 20,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 8,
  },
});
