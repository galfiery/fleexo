import { Check, Lightbulb, Send } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import Button from "@/components/ui/Button";
import InputField from "@/components/ui/InputField";
import { useTheme } from "@/features/theme/useTheme";
import { useFeedback } from "../hooks/useFeedback";

interface FeedbackCardProps {
  /** Called once, shortly after a successful submission, to close the modal. */
  onSubmitted?: () => void;
}

/**
 * Feedback / feature-request form. Rendered as the content of the modal
 * opened from the profile screen's Support section (see
 * ProfileScreen.tsx -> handleFeedbackPress) — never shown automatically,
 * never blocks the rest of the app. Submits directly to POST /feedback,
 * which emails the suggestion to the team; there is no analytics/tracking
 * involved. The modal chrome (AppModalHost) already renders the title, so
 * this component starts with the illustration.
 */
export function FeedbackCard({ onSubmitted }: FeedbackCardProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const {
    message,
    setMessage,
    handleSubmit,
    isSubmitting,
    submitted,
    validationError,
    charactersRemaining,
    maxLength,
  } = useFeedback({ onSuccess: onSubmitted });

  const showCounter = charactersRemaining <= 100;

  return (
    <View style={styles.wrapper}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.illustrationContainer}>
          <View
            style={[
              styles.illustrationCircle,
              { backgroundColor: "rgba(139, 92, 246, 0.12)" },
            ]}
          >
            <Lightbulb size={44} color={colors.primary} />
          </View>
        </View>

        <Text style={[styles.description, { color: colors.textSecondary }]}>
          {t("forms.feedback.description")}
        </Text>

        <View style={styles.fieldGroup}>
          <InputField
            placeholder={t("forms.feedback.placeholder")}
            value={message}
            onChangeText={setMessage}
            multiline
            numberOfLines={4}
            maxLength={maxLength}
            editable={!isSubmitting}
          />

          {showCounter && (
            <Text style={[styles.counter, { color: colors.textSecondary }]}>
              {charactersRemaining}
            </Text>
          )}

          {validationError && (
            <Text style={styles.errorText}>{validationError}</Text>
          )}
        </View>

        {submitted ? (
          <View style={styles.successRow}>
            <Check size={18} color="#10b981" />
            <Text style={[styles.successText, { color: colors.textPrimary }]}>
              {t("forms.feedback.success")}
            </Text>
          </View>
        ) : (
          <Button
            variant="primary"
            icon={<Send size={18} color="#ffffff" />}
            text={
              isSubmitting
                ? t("forms.feedback.sending")
                : t("forms.feedback.send")
            }
            fullWidth
            disabled={isSubmitting || message.trim().length === 0}
            onPress={handleSubmit}
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: "transparent",
  },
  container: {
    flex: 1,
    paddingTop: 8,
    backgroundColor: "transparent",
  },
  contentContainer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    gap: 16,
  },
  illustrationContainer: {
    alignItems: "center",
    marginBottom: 4,
  },
  illustrationCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  fieldGroup: {
    gap: 6,
  },
  counter: {
    fontSize: 12,
    textAlign: "right",
  },
  errorText: {
    color: "#ef4444",
    fontSize: 13,
  },
  successRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
  },
  successText: {
    fontSize: 14,
    fontWeight: "500",
  },
});
