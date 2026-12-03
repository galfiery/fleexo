import ScreenBackground from "@/components/ui/ScreenBackground";
import Header from "@/features/layout/components/Header";
import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";

interface ProfileScreenLayoutProps {
  title: string;
  children: React.ReactNode;
  isEditing?: boolean;
  onEditing?: () => void;
  /** For screens with text inputs: keeps the content above the keyboard. */
  avoidKeyboard?: boolean;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

/** Shell shared by the profile sub-screens: background, header, scroll. */
export default function ProfileScreenLayout({
  title,
  children,
  isEditing,
  onEditing,
  avoidKeyboard = false,
  style,
  contentContainerStyle,
}: ProfileScreenLayoutProps) {
  const content = (
    <ScrollView
      style={styles.fill}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps={avoidKeyboard ? "handled" : undefined}
      contentContainerStyle={contentContainerStyle}
    >
      {children}
    </ScrollView>
  );

  return (
    <View style={[styles.fill, style]}>
      <ScreenBackground />

      <Header
        title={title}
        backButton
        isEditing={isEditing}
        onEditing={onEditing}
        showNotifications={false}
      />

      {avoidKeyboard ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.fill}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
