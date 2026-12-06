import { Check, Key, X } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";

import Button from "@/components/ui/Button";
import FormKeyboardScreen from "@/components/ui/FormKeyboardScreen";
import InputField from "@/components/ui/InputField";
import { useChangePassword } from "@/features/auth/hooks/useChangePassword";
import { confirmPasswordError } from "@/features/auth/utils/authValidation";
import { formErrors } from "@/utils/formErrors";
import { changePasswordSchema, checkForm } from "@fleexo/shared";
import { spacing } from "@/features/theme/spacing";
import { fontSize } from "@/features/theme/typography";
import { useTheme } from "@/features/theme/useTheme";

interface PasswordFormProps {
  onSave: () => void;
  onCancel: () => void;
}

export default function PasswordForm({ onSave, onCancel }: PasswordFormProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { changePassword, isLoading, isSuccess, error } = useChangePassword();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = useCallback(() => {
    const { data, issues } = checkForm(changePasswordSchema, {
      currentPassword,
      newPassword,
    });
    const newErrors: Record<string, string> = formErrors(issues, t, {
      currentPassword: {
        required: "forms.password.validation.currentRequired",
      },
      newPassword: {
        required: "forms.password.validation.newRequired",
        tooShort: "forms.password.validation.minLength",
      },
    });
    const confirm = confirmPasswordError(newPassword, confirmPassword);
    if (confirm)
      newErrors.confirmPassword = t(
        confirm === "required"
          ? "forms.password.validation.confirmRequired"
          : "forms.password.validation.mismatch",
      );

    setErrors(newErrors);
    return data !== undefined && !confirm;
  }, [currentPassword, newPassword, confirmPassword, t]);

  const isFormValid = useMemo(() => {
    return (
      currentPassword.trim() !== "" &&
      newPassword.trim() !== "" &&
      confirmPassword.trim() !== "" &&
      newPassword === confirmPassword
    );
  }, [currentPassword, newPassword, confirmPassword]);

  useEffect(() => {
    if (isSuccess) onSave();
  }, [isSuccess]);

  const handleSave = useCallback(() => {
    if (!validateForm()) return;
    changePassword({ currentPassword, newPassword });
  }, [validateForm, currentPassword, newPassword, changePassword]);

  return (
    <FormKeyboardScreen
      scrollStyle={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      <InputField
        icon={
          <Key
            size={20}
            color={errors.currentPassword ? colors.error : colors.primaryMuted}
          />
        }
        placeholder={t("forms.password.currentPlaceholder")}
        value={currentPassword}
        onChangeText={(text) => {
          setCurrentPassword(text);
          if (errors.currentPassword)
            setErrors((e) => ({ ...e, currentPassword: "" }));
        }}
        type="password"
        disabled={isLoading}
        style={errors.currentPassword ? styles.inputError : undefined}
      />
      {errors.currentPassword && (
        <Text style={[styles.fieldError, { color: colors.error }]}>
          {errors.currentPassword}
        </Text>
      )}

      <InputField
        icon={
          <Key
            size={20}
            color={errors.newPassword ? colors.error : colors.primaryMuted}
          />
        }
        placeholder={t("forms.password.newPlaceholder")}
        value={newPassword}
        onChangeText={(text) => {
          setNewPassword(text);
          if (errors.newPassword) setErrors((e) => ({ ...e, newPassword: "" }));
        }}
        type="password"
        disabled={isLoading}
        style={errors.newPassword ? styles.inputError : undefined}
      />
      {errors.newPassword && (
        <Text style={[styles.fieldError, { color: colors.error }]}>
          {errors.newPassword}
        </Text>
      )}

      <InputField
        icon={
          <Key
            size={20}
            color={errors.confirmPassword ? colors.error : colors.primaryMuted}
          />
        }
        placeholder={t("forms.password.confirmPlaceholder")}
        value={confirmPassword}
        onChangeText={(text) => {
          setConfirmPassword(text);
          if (errors.confirmPassword)
            setErrors((e) => ({ ...e, confirmPassword: "" }));
        }}
        type="password"
        disabled={isLoading}
        style={errors.confirmPassword ? styles.inputError : undefined}
      />
      {errors.confirmPassword && (
        <Text style={[styles.fieldError, { color: colors.error }]}>
          {errors.confirmPassword}
        </Text>
      )}

      {error && (
        <View style={styles.errorBox}>
          <Text style={[styles.errorText, { color: colors.error }]}>
            {(error as Error).message === "wrong_password"
              ? t("forms.password.wrongCurrent")
              : t("forms.password.error")}
          </Text>
        </View>
      )}

      <View style={styles.buttonsContainer}>
        <Button
          variant="primary"
          icon={<Check size={20} color="#ffffff" />}
          text={t("forms.password.save")}
          fullWidth
          disabled={isLoading || !isFormValid}
          onPress={handleSave}
        />
        <Button
          variant="outline"
          icon={<X size={18} color={colors.primary} />}
          text={t("common.cancel")}
          fullWidth
          disabled={isLoading}
          onPress={onCancel}
        />
      </View>
    </FormKeyboardScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
    paddingTop: spacing.lg,
  },
  contentContainer: {
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  buttonsContainer: {
    marginTop: spacing.xxl,
    gap: spacing.md,
  },
  inputError: {
    borderColor: "rgba(239, 68, 68, 0.4)",
  },
  fieldError: {
    fontSize: fontSize.sm,
    marginTop: -14,
    marginBottom: spacing.md,
    marginLeft: spacing.xs,
  },
  errorBox: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: spacing.xs,
  },
  errorText: {
    fontSize: 13,
    fontWeight: "500",
  },
});
