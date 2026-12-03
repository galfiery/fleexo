import React, { useEffect, useRef } from "react";
import {
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  StatusBar,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export interface GlowBlob {
  top?: number;
  left?: number;
  right?: number;
  width: number;
  height: number;
  color: string;
  shadow: string;
}

interface AuthScreenShellProps {
  children: React.ReactNode;
  /** Decorative background blobs — omit for screens that don't use them (e.g. ResetPassword). */
  glowBlobs?: readonly GlowBlob[];
  /** Extra top inset added on top of the safe area, iOS only (Android always adds a fixed 12). */
  topPaddingIOS: number;
  contentPaddingBottom: number;
  /** Lets the content stretch to fill the screen so `containerStyle`'s justifyContent: "center" can vertically center it. */
  scrollFlexGrow?: boolean;
  /** Each screen's own `container` style (padding, flex/justifyContent) — layout varies per screen and stays screen-owned. */
  containerStyle?: StyleProp<ViewStyle>;
  /** Forwarded to the internal ScrollView — for screens that scroll to a focused input. */
  scrollRef?: React.RefObject<ScrollViewInstance | null>;
}

/**
 * Shared shell for the auth flow screens (Login, Register, ForgotPassword,
 * ResetPassword, VerifyEmail): the photo background, status bar, optional
 * glow blobs, keyboard-avoiding scroll view, and fade-in animation were
 * previously copy-pasted into every one of those screens.
 */
export default function AuthScreenShell({
  children,
  glowBlobs,
  topPaddingIOS,
  contentPaddingBottom,
  scrollFlexGrow = false,
  containerStyle,
  scrollRef,
}: AuthScreenShellProps) {
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const topPadding =
    Platform.OS === "android"
      ? (insets.top > 0 ? insets.top : (StatusBar.currentHeight ?? 24)) + 12
      : insets.top + topPaddingIOS;

  return (
    <View style={styles.flex} accessibilityIgnoresInvertColors>
      <Image
        source={require("../../../assets/images/auth_background.png")}
        style={styles.background}
        resizeMode="cover"
      />
      <StatusBar barStyle="dark-content" />

      {glowBlobs && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {glowBlobs.map((blob, i) => (
            <View
              key={i}
              style={{
                position: "absolute",
                top: blob.top,
                left: blob.left,
                right: blob.right,
                width: blob.width,
                height: blob.height,
                borderRadius: blob.width / 2,
                backgroundColor: blob.color,
                shadowColor: blob.shadow,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.55,
                shadowRadius: blob.width / 2.5,
              }}
            />
          ))}
        </View>
      )}

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[
            scrollFlexGrow && styles.flexGrow,
            { paddingTop: topPadding, paddingBottom: contentPaddingBottom },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        ></ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  // Explicit size: otherwise the asset's intrinsic dimensions win over absoluteFill.
  background: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
  flexGrow: { flexGrow: 1 },
  footer: { alignItems: "center", marginTop: 28 },
  footerText: {
    fontSize: 12,
    color: "rgba(80, 60, 120, 0.35)",
    fontWeight: "500",
  },
});
