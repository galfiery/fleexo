import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ScrollViewProps,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";

interface FormKeyboardScreenProps {
  children: React.ReactNode;
  /** Rendered inside the wrapper, above the scrollable content (e.g. tabs). */
  header?: React.ReactNode;
  /** Rendered inside the wrapper, below the scrollable content — stays put while the content scrolls. */
  footer?: React.ReactNode;
  wrapperStyle?: ViewStyle;
  scrollStyle?: ScrollViewProps["style"];
  contentContainerStyle?: ScrollViewProps["contentContainerStyle"];
}

/**
 * Shared shell for form screens: a KeyboardAvoidingView wrapping a
 * ScrollView, matching the iOS "padding" / Android "height" keyboard
 * behavior every form in the app already used independently.
 */
export default function FormKeyboardScreen({
  children,
  header,
  footer,
  wrapperStyle,
  scrollStyle,
  contentContainerStyle,
}: FormKeyboardScreenProps) {
  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoid}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
    >
      <View style={[styles.wrapper, wrapperStyle]}>
        {header}
        <ScrollView
          style={scrollStyle}
          contentContainerStyle={contentContainerStyle}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
        {footer}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoid: { flex: 1 },
  wrapper: { flex: 1, backgroundColor: "transparent" },
});
