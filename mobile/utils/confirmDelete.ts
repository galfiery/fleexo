import { Alert, Platform } from "react-native";

interface ConfirmDeleteParams {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
}

/**
 * Shared cancel/delete confirmation Alert, matching the two-button
 * (cancel / destructive) pattern used across every delete flow in the app.
 *
 * react-native-web's Alert.alert is a no-op, so on web this falls back to
 * the browser's own confirm dialog (which can't show custom button labels).
 */
export function confirmDelete({
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
}: ConfirmDeleteParams) {
  if (Platform.OS === "web") {
    if (
      window.confirm(`${title}

${message}`)
    )
      onConfirm();
    return;
  }

  Alert.alert(title, message, [
    { text: cancelLabel, style: "cancel" },
    { text: confirmLabel, style: "destructive", onPress: onConfirm },
  ]);
}
