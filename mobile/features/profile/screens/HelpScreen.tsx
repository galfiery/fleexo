import GlassCard from "@/components/ui/GlassCard";
import { useTheme } from "@/features/theme/useTheme";
import { ChevronDown, ChevronRight, Mail } from "lucide-react-native";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import ProfileScreenLayout from "../components/ProfileScreenLayout";

interface FaqContent {
  question: string;
  answer: string;
}

export default function HelpScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const faqs = [
    {
      id: "q1",
      ...(t("pages.help.faqs.q1", { returnObjects: true }) as FaqContent),
    },
    {
      id: "q2",
      ...(t("pages.help.faqs.q2", { returnObjects: true }) as FaqContent),
    },
    {
      id: "q3",
      ...(t("pages.help.faqs.q3", { returnObjects: true }) as FaqContent),
    },
    {
      id: "q4",
      ...(t("pages.help.faqs.q4", { returnObjects: true }) as FaqContent),
    },
    {
      id: "q5",
      ...(t("pages.help.faqs.q5", { returnObjects: true }) as FaqContent),
    },
  ];

  const toggleFAQ = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const handleContactEmail = () => {
    Linking.openURL("mailto:developerunrealfarm@gmail.com");
  };

  return (
    <ProfileScreenLayout
      title={t("pages.profile.menu.help")}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Contact Section */}
      <View style={styles.sectionContainer}>
        <Text style={[styles.sectionTitle, { color: colors.primaryMuted }]}>
          {t("pages.help.contactUs")}
        </Text>
        <GlassCard>
          <TouchableOpacity
            style={styles.contactItem}
            onPress={handleContactEmail}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.contactIcon,
                { backgroundColor: colors.primary + "1F" },
              ]}
            >
              <Mail size={22} color={colors.primary} />
            </View>
            <View style={styles.contactInfo}>
              <Text
                style={[styles.contactLabel, { color: colors.textPrimary }]}
              >
                {t("pages.help.email")}
              </Text>
              <Text
                style={[styles.contactValue, { color: colors.primaryMuted }]}
              >
                developerunrealfarm@gmail.com
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </GlassCard>
      </View>

      {/* FAQ Section */}
      <View style={styles.sectionContainer}>
        <Text style={[styles.sectionTitle, { color: colors.primaryMuted }]}>
          {t("pages.help.faqTitle")}
        </Text>
        <GlassCard>
          {faqs.map((faq, index) => (
            <View key={faq.id}>
              {index > 0 && (
                <View
                  style={[
                    styles.faqDivider,
                    { backgroundColor: colors.border },
                  ]}
                />
              )}
              <TouchableOpacity
                style={styles.faqItem}
                onPress={() => toggleFAQ(faq.id)}
                activeOpacity={0.7}
              >
                <View style={styles.faqHeader}>
                  <Text
                    style={[styles.faqQuestion, { color: colors.textPrimary }]}
                  >
                    {faq.question}
                  </Text>
                  <ChevronDown
                    size={18}
                    color={colors.textMuted}
                    style={[expandedId === faq.id && styles.chevronExpanded]}
                  />
                </View>
                {expandedId === faq.id && (
                  <Text
                    style={[styles.faqAnswer, { color: colors.primaryMuted }]}
                  >
                    {faq.answer}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          ))}
        </GlassCard>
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

  // Contact
  contactItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
  },
  contactIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  contactInfo: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 2,
    letterSpacing: 0.1,
  },
  contactValue: {
    fontSize: 13,
    fontWeight: "500",
  },

  // FAQ
  faqItem: {
    padding: 16,
  },
  faqHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  faqQuestion: {
    fontSize: 15,
    fontWeight: "600",
    flex: 1,
    marginRight: 12,
    letterSpacing: 0.1,
  },
  chevronExpanded: {
    transform: [{ rotate: "180deg" }],
  },
  faqAnswer: {
    fontSize: 14,
    lineHeight: 22,
    marginTop: 12,
    fontWeight: "400",
  },
  faqDivider: {
    height: 1,
    marginHorizontal: 16,
  },

  bottomSpacer: {
    height: 24,
  },
});
