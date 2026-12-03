import Button from "@/components/ui/Button";
import { useTheme } from "@/features/theme/useTheme";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, type ScrollViewInstance, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AuthCard from "../components/AuthCard";
import AuthHeader from "../components/AuthHeader";
import AuthInput from "../components/AuthInput";
import AuthLinkRow from "../components/AuthLinkRow";
import AuthScreenShell from "../components/AuthScreenShell";
import GLOW_BLOBS from "../constants/glowBlobs";
import { useSendVerificationEmail } from "../hooks/useRegister";
import { isValidEmail, validatePasswordPair } from "../utils/authValidation";

const PASSWORD_MESSAGES = {
  required: "pages.register.passwordRequired",
  tooShort: "pages.register.passwordTooShort",
} as const;

const CONFIRM_MESSAGES = {
  required: "pages.register.confirmPasswordRequired",
  mismatch: "pages.register.passwordMismatch",
} as const;

export default function RegisterScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { sendVerificationEmail, isLoading } = useSendVerificationEmail();

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const scrollViewRef = useRef<ScrollViewInstance>(null);

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.firstName.trim())
      newErrors.firstName = t("pages.register.firstNameRequired");
    if (!formData.lastName.trim())
      newErrors.lastName = t("pages.register.lastNameRequired");
    if (!formData.email.trim())
      newErrors.email = t("pages.register.emailRequired");
    else if (!isValidEmail(formData.email))
      newErrors.email = t("pages.register.emailInvalid");

    const pw = validatePasswordPair(
      formData.password,
      formData.confirmPassword,
    );
    if (pw.password) newErrors.password = t(PASSWORD_MESSAGES[pw.password]);
    if (pw.confirm) newErrors.confirmPassword = t(CONFIRM_MESSAGES[pw.confirm]);

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = () => {
    if (!validateForm()) return;
    sendVerificationEmail({
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      password: formData.password,
    });
  };

  return (
    <AuthScreenShell
      glowBlobs={GLOW_BLOBS}
      topPaddingIOS={20}
      contentPaddingBottom={insets.bottom + 24}
      containerStyle={styles.container}
      scrollRef={scrollViewRef}
    >
      <AuthHeader onBack={() => router.back()} />

      <AuthCard style={{ marginBottom: 20 }}>
        <AuthInput
          label={t("pages.register.name")}
          value={formData.firstName}
          onChangeText={(text) => updateField("firstName", text)}
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.firstName}
          editable={!isLoading}
        />

        <AuthInput
          label={t("pages.register.surname")}
          value={formData.lastName}
          onChangeText={(text) => updateField("lastName", text)}
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.lastName}
          editable={!isLoading}
        />

        <AuthInput
          label={t("pages.register.email")}
          value={formData.email}
          onChangeText={(text) => updateField("email", text)}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          error={errors.email}
          editable={!isLoading}
        />

        <AuthInput
          label={t("pages.register.password")}
          password
          value={formData.password}
          onChangeText={(text) => updateField("password", text)}
          error={errors.password}
          editable={!isLoading}
        />

        <AuthInput
          label={t("pages.register.repeatPassword")}
          password
          value={formData.confirmPassword}
          onChangeText={(text) => updateField("confirmPassword", text)}
          error={errors.confirmPassword}
          editable={!isLoading}
        />

        <Button
          variant="primary"
          text={
            isLoading ? t("common.loading") : t("pages.register.registerButton")
          }
          fullWidth
          onPress={handleRegister}
          disabled={isLoading}
          style={{ ...styles.registerButton, shadowColor: colors.primary }}
        />

        <AuthLinkRow
          text={t("pages.register.hasAccount")}
          linkText={t("pages.register.login")}
          onPress={() => router.back()}
        />
      </AuthCard>
    </AuthScreenShell>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 24 },
  registerButton: {
    marginTop: 8,
    marginBottom: 20,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 8,
  },
});
