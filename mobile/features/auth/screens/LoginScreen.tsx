import Button from "@/components/ui/Button";
import { PRIVACY_POLICY_URL } from "@/constants/urls";
import SocialButton from "@/features/auth/components/SocialButton";
import { useTheme } from "@/features/theme/useTheme";
import { openExternalUrl } from "@/utils/openExpernalUrl";
import { loginSchema } from "@fleexo/shared";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AuthCard from "../components/AuthCard";
import AuthHeader from "../components/AuthHeader";
import AuthInput from "../components/AuthInput";
import AuthLinkRow from "../components/AuthLinkRow";
import AuthScreenShell from "../components/AuthScreenShell";
import GLOW_BLOBS from "../constants/glowBlobs";
import { useAppleLogin } from "../hooks/useAppleLogin";
import { useGoogleLogin } from "../hooks/useGoogleLogin";
import { useLogin } from "../hooks/useLogin";

export default function LoginScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { login, isLoading } = useLogin();
  const { signIn: googleSignIn, isLoading: isGoogleLoading } = useGoogleLogin();
  const {
    signIn: appleSignIn,
    isLoading: isAppleLoading,
    isAvailable: isAppleAvailable,
  } = useAppleLogin();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );

  const validateForm = () => {
    const newErrors: { email?: string; password?: string } = {};
    // Same schema as the server. The email is trimmed only here, so that
    // blank input is caught: the request still sends it as typed.
    const result = loginSchema.safeParse({ email: email.trim(), password });
    for (const issue of result.error?.issues ?? []) {
      if (issue.path[0] === "email")
        newErrors.email = t("pages.register.emailRequired");
      if (issue.path[0] === "password")
        newErrors.password = t("pages.register.passwordRequired");
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = () => {
    if (!validateForm()) return;
    login({ email, password });
  };

  return (
    <AuthScreenShell
      glowBlobs={GLOW_BLOBS}
      topPaddingIOS={16}
      contentPaddingBottom={insets.bottom + 40}
      scrollFlexGrow
      containerStyle={styles.container}
    >
      <AuthHeader />

      <AuthCard style={{ padding: 28 }}>
        <AuthInput
          label={t("pages.login.email")}
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            if (errors.email) setErrors({ ...errors, email: undefined });
          }}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          error={errors.email}
          editable={!isLoading}
        />

        <AuthInput
          label={t("pages.login.password")}
          password
          value={password}
          onChangeText={(v) => {
            setPassword(v);
            if (errors.password) setErrors({ ...errors, password: undefined });
          }}
          error={errors.password}
          editable={!isLoading}
        />

        {/* Forgot password */}
        <TouchableOpacity
          onPress={() => router.push("/(auth)/forgot-password")}
          style={styles.forgotPasswordRow}
        >
          <Text style={[styles.forgotPasswordLink, { color: colors.primary }]}>
            {t("pages.login.forgotPassword")}
          </Text>
        </TouchableOpacity>

        {/* Submit */}
        <Button
          variant="primary"
          text={isLoading ? t("common.loading") : t("pages.login.login")}
          fullWidth
          onPress={handleLogin}
          style={{ ...styles.loginButton, shadowColor: colors.primary }}
          disabled={isLoading}
        />

        {/* Divider */}
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>{t("pages.login.or")}</Text>
          <View style={styles.dividerLine} />
        </View>

        <View style={styles.socialButtons}>
          {isAppleAvailable && (
            <SocialButton
              variant="google"
              label={t("pages.login.continueWithGoogle")}
              onPress={googleSignIn}
              loading={isGoogleLoading}
            />
          )}
          {isAppleAvailable && (
            <SocialButton
              variant="apple"
              label={t("pages.login.continueWithApple")}
              onPress={appleSignIn}
              loading={isAppleLoading}
            />
          )}
        </View>

        {/* Register */}
        <AuthLinkRow
          text={t("pages.login.noAccount")}
          linkText={t("pages.login.register")}
          onPress={() => router.push("/(auth)/register")}
          style={{ marginBottom: 10 }}
        />

        <AuthLinkRow
          linkText={t("pages.register.privacyLink")}
          onPress={() => openExternalUrl(PRIVACY_POLICY_URL)}
        />
      </AuthCard>
    </AuthScreenShell>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, justifyContent: "center" },
  forgotPasswordRow: {
    alignSelf: "flex-end",
    marginTop: -12,
    marginBottom: 20,
  },
  forgotPasswordLink: {
    fontSize: 13,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  loginButton: {
    marginTop: 4,
    marginBottom: 16,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 8,
  },
  divider: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(139, 92, 246, 0.10)",
  },
  dividerText: {
    fontSize: 13,
    color: "#8559ebc8",
    paddingHorizontal: 14,
    fontWeight: "600",
  },
  socialButtons: { gap: 12, marginBottom: 20 },
});
