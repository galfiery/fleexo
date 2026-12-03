import Button from "@/components/ui/Button";
import { useTheme } from "@/features/theme/useTheme";
import { LucideIcon } from "lucide-react-native";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  icon: LucideIcon;
  title: string;
  message: string;
  confirmIcon: LucideIcon;
  confirmLabel: string;
  dismissLabel: string;
  onConfirm: () => void;
  onDismiss: () => void;
};

/**
 * Full-screen two-choice prompt (icon, title, message, confirm/dismiss) used
 * as AppModal content by the app's lifecycle prompts.
 */
export function PromptModal({
  icon: Icon,
  title,
  message,
  confirmIcon: ConfirmIcon,
  confirmLabel,
  dismissLabel,
  onConfirm,
  onDismiss,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom + 24 }]}>
      <View
        style={[styles.iconBadge, { backgroundColor: colors.primary + "1F" }]}
      >
        <Icon size={36} color={colors.primary} />
      </View>

      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      <Text style={[styles.message, { color: colors.textSecondary }]}>
        {message}
      </Text>

      <View style={styles.actions}>
        <Button
          variant="primary"
          icon={<ConfirmIcon size={20} color="#ffffff" />}
          text={confirmLabel}
          fullWidth
          onPress={onConfirm}
        />
        <Button
          variant="outline"
          text={dismissLabel}
          fullWidth
          onPress={onDismiss}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  iconBadge: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 10,
    textAlign: "center",
  },
  message: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 32,
  },
  actions: {
    width: "100%",
    gap: 12,
  },
});
