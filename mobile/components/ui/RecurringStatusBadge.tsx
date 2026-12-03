import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View, ViewStyle } from "react-native";

interface RecurringStatusBadgeProps {
  active: boolean;
  /** Overrides the default (recurring transaction) wording. */
  label?: string;
  style?: ViewStyle;
}

/**
 * The "Active"/"Paused" pill — originally only shown in ManageRecurringModal,
 * pulled out here so the main expense list (ExpenseRow/ExpenseCard) can
 * show the exact same badge rather than a visually-similar copy. Reuses
 * the same forms.recurringManagement.active/paused translation keys.
 *
 */
export function RecurringStatusBadge({
  active,
  label,
  style,
}: RecurringStatusBadgeProps) {
  const { t } = useTranslation();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: active
            ? "rgba(5,150,105,0.12)"
            : "rgba(107,114,128,0.12)",
          borderColor: active ? "rgba(5,150,105,0.3)" : "rgba(107,114,128,0.3)",
        },
        style,
      ]}
    >
      <Text style={[styles.text, { color: active ? "#059669" : "#6B7280" }]}>
        {label ??
          (active
            ? t("forms.recurringManagement.active")
            : t("forms.recurringManagement.paused"))}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  text: {
    fontSize: 11,
    fontWeight: "700",
  },
});
