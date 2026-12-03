import { WEBSITE_URL } from "@/constants/urls";
import GlassCard from "@/components/ui/GlassCard";
import { useTheme } from "@/features/theme/useTheme";
import Constants from "expo-constants";
import { ChevronRight, ExternalLink } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";
import {
  Image,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ProfileScreenLayout from "../components/ProfileScreenLayout";

export default function AboutScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const build =
    Platform.OS === "ios"
      ? Constants.expoConfig?.ios?.buildNumber
      : Constants.expoConfig?.android?.versionCode;

  const handleOpenWebsite = () => Linking.openURL(WEBSITE_URL);

  return (
    <ProfileScreenLayout
      title={t("pages.profile.menu.about")}
      style={{ paddingBottom: insets.bottom + 60 }}
      contentContainerStyle={styles.scrollContent}
    >
      {/* App Info */}
      <View style={styles.logoSection}>
        <Image
          source={require("../../../assets/images/fleexo-logo-official-1.png")}
          style={{ width: 200, height: 125, resizeMode: "contain" }}
        />
        <Text style={[styles.appTagline, { color: colors.primaryMuted }]}>
          {t("pages.about.appTagline")}
        </Text>
        <Text style={[styles.appVersion, { color: colors.textMuted }]}>
          {t("pages.about.version", {
            version: `${Constants.expoConfig?.version || "1.0.0"}`,
            build: build || "1",
          })}
        </Text>
      </View>

      {/* Links */}
      <View style={styles.sectionContainer}>
        <GlassCard>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={handleOpenWebsite}
            activeOpacity={0.7}
          >
            <View style={styles.menuItemLeft}>
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: colors.primary + "1F" },
                ]}
              >
                <ExternalLink size={20} color={colors.primary} />
              </View>
              <Text style={[styles.menuLabel, { color: colors.textPrimary }]}>
                {t("pages.about.website")}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </GlassCard>
      </View>

      {/* About */}
      <View style={styles.sectionContainer}>
        <Text style={[styles.sectionTitle, { color: colors.primaryMuted }]}>
          {t("pages.about.aboutTitle")}
        </Text>
        <GlassCard style={styles.aboutCard}>
          <Text style={[styles.aboutText, { color: colors.primaryMuted }]}>
            {t("pages.about.aboutText")}
          </Text>
          <View style={styles.companyLogoSection}>
            <Image
              source={require("../../../assets/images/unreal-farm-logo-01.png")}
              style={styles.image}
            />
          </View>
        </GlassCard>
      </View>

      {/* Copyright */}
      <View style={styles.copyright}>
        <Text style={[styles.copyrightText, { color: colors.textMuted }]}>
          {t("pages.about.copyright", { year: new Date().getFullYear() })}
        </Text>
      </View>

      <View style={styles.bottomSpacer} />
    </ProfileScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 24,
    paddingTop: 8,
  },
  sectionContainer: {
    marginHorizontal: 20,
    marginVertical: 10,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },

  // Logo section
  logoSection: {
    alignItems: "center",
    paddingTop: 40,
    paddingBottom: 24,
  },
  appTagline: {
    fontSize: 15,
    marginBottom: 6,
    textAlign: "center",
    fontWeight: "500",
    letterSpacing: 0.2,
  },
  appVersion: {
    fontSize: 13,
    fontWeight: "500",
  },

  // Menu item
  menuItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
  },
  menuItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: 0.1,
  },

  // About card
  aboutCard: {
    padding: 20,
  },
  aboutText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "400",
    marginBottom: 20,
  },
  companyLogoSection: {
    alignItems: "center",
  },
  image: {
    width: 200,
    height: 100,
    resizeMode: "contain",
  },

  // Copyright
  copyright: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    alignItems: "center",
  },
  copyrightText: {
    fontSize: 12,
    fontWeight: "500",
  },

  bottomSpacer: {
    height: 24,
  },
});
