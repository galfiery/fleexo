import { useAppModal } from "@/components/modals/context/AppModalContext";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import InputField from "@/components/ui/InputField";
import GlassCard from "@/components/ui/GlassCard";
import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { getInitials } from "@/features/auth/utils/user-display";
import {
  MAX_ALIAS_LENGTH,
  MAX_NAME_LENGTH,
  updateUserSettingsSchema,
  type UpdateUserSettingsRequest,
} from "@fleexo/shared";
import { useUpdateUserSettings } from "@/features/settings/hooks/useUpdateUserSettings";
import { useUserSettings } from "@/features/settings/hooks/useUserSettings";
import { useTheme } from "@/features/theme/useTheme";
import { useSchemaValid } from "@/hooks/useSchemaValid";
import { AtSign, Check, Key, Mail, User } from "lucide-react-native";
import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PasswordForm from "../components/forms/PasswordForm";
import ProfileScreenLayout from "../components/ProfileScreenLayout";

export default function PersonalInfoScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const loggedUser = useAuthStore((state) => state.user);
  const insets = useSafeAreaInsets();

  const { userSettings, reload } = useUserSettings();
  const { updateUserSettings, loading: updating } = useUpdateUserSettings();
  const [fadeAnim] = useState(new Animated.Value(1));
  const { open } = useAppModal();

  const [formData, setFormData] = useState<
    Pick<UpdateUserSettingsRequest, "firstName" | "lastName" | "alias">
  >({
    firstName: loggedUser?.firstName || "",
    lastName: loggedUser?.lastName || "",
    alias: loggedUser?.alias || "",
  });

  useEffect(() => {
    if (userSettings) {
      setFormData({
        firstName: userSettings.firstName,
        lastName: userSettings.lastName,
        alias: userSettings.alias || "",
      });
    }
  }, [userSettings]);

  // Names can't be emptied: the server would refuse them.
  const isFormValid = useSchemaValid(updateUserSettingsSchema, formData);

  const handleSave = async () => {
    await updateUserSettings(formData);
    await reload();
    animateFade();
  };

  const handleOpenChangePassword = useCallback(() => {
    open(
      (close) => (
        <PasswordForm
          onSave={() => {
            close();
          }}
          onCancel={close}
        />
      ),
      { title: t("forms.password.title") },
    );
  }, []);

  const animateFade = () => {
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 0.5,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <ProfileScreenLayout
      title={t("pages.profile.menu.personalInfo")}
      avoidKeyboard
      style={{ paddingBottom: insets.bottom + 50 }}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Avatar */}
      <View style={styles.sectionContainer}>
        <GlassCard style={[styles.card, styles.avatarCard]}>
          <Animated.View style={[styles.avatarInner, { opacity: fadeAnim }]}>
            <Avatar
              label={getInitials({
                firstName: formData.firstName,
                lastName: formData.lastName,
              })}
              size={60}
              fontSize={28}
              style={[
                styles.avatar,
                {
                  backgroundColor: colors.primary + "33",
                  borderColor: colors.primary + "59",
                },
              ]}
              textStyle={[styles.avatarText, { color: colors.primary }]}
            />
            <Text style={[styles.userName, { color: colors.textPrimary }]}>
              {formData.firstName} {formData.lastName}
            </Text>
            <Text style={[styles.userEmail, { color: colors.primaryMuted }]}>
              {loggedUser?.email}
            </Text>
          </Animated.View>
        </GlassCard>
      </View>

      {/* Personal Info */}
      <View style={styles.sectionContainer}>
        <GlassCard style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.primaryMuted }]}>
            {t("pages.profile.personalInfoScreen.personalInfo") ||
              "Informazioni personali"}
          </Text>

          <View style={styles.formContainer}>
            <InputField
              icon={<User size={20} color={colors.primary} />}
              placeholder={t("pages.profile.personalInfoScreen.firstName")}
              value={formData.firstName || ""}
              maxLength={MAX_NAME_LENGTH}
              onChangeText={(text) =>
                setFormData({ ...formData, firstName: text })
              }
              editable={true}
            />

            <InputField
              icon={<User size={20} color={colors.primary} />}
              placeholder={t("pages.profile.personalInfoScreen.lastName")}
              value={formData.lastName || ""}
              maxLength={MAX_NAME_LENGTH}
              onChangeText={(text) =>
                setFormData({ ...formData, lastName: text })
              }
              editable={true}
            />

            <InputField
              icon={<AtSign size={20} color={colors.primary} />}
              placeholder="Alias"
              value={formData.alias || ""}
              maxLength={MAX_ALIAS_LENGTH}
              onChangeText={(text) => setFormData({ ...formData, alias: text })}
              editable={true}
            />

            <InputField
              icon={<Mail size={20} color={colors.primary} />}
              placeholder="Email"
              value={loggedUser?.email || ""}
              onChangeText={() => {}}
              editable={false}
              keyboardType="email-address"
            />

            <InputField
              icon={<Key size={20} color={colors.primary} />}
              placeholder="Password"
              type="password"
              value={"password"}
              onChangeText={() => {}}
              onPress={handleOpenChangePassword}
              editable={true}
            />
          </View>
        </GlassCard>
      </View>

      <View style={styles.buttonsContainer}>
        <Button
          variant="primary"
          icon={<Check size={20} color="#ffffff" />}
          text={updating ? t("common.loading") : t("common.save")}
          fullWidth
          onPress={handleSave}
          disabled={updating || !isFormValid}
        />
      </View>
    </ProfileScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 32,
  },
  sectionContainer: {
    marginHorizontal: 20,
    marginVertical: 10,
  },

  card: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },

  // Avatar card
  avatarCard: {
    paddingVertical: 15,
  },
  avatarInner: {
    alignItems: "center",
  },
  avatar: {
    borderWidth: 2,
    marginBottom: 16,
  },
  avatarText: {
    fontWeight: "600",
  },
  userName: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 4,
    letterSpacing: 0.2,
  },
  userEmail: {
    fontSize: 14,
    fontWeight: "500",
    letterSpacing: 0.2,
  },

  // Info card
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 16,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },

  buttonsContainer: {
    marginTop: 8,
    marginHorizontal: 20,
    gap: 12,
  },
  formContainer: {
    gap: 10,
  },
});
