import { useTheme } from "@/features/theme/useTheme";
import { BlurView } from "expo-blur";
import React from "react";
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

type GlassCardProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Tint drawn over the blur; defaults to the theme's glass overlay. */
  overlayColor?: string;
};

/** Frosted-glass card: native blur on iOS, a solid fallback elsewhere. */
export default function GlassCard({
  children,
  style,
  overlayColor,
}: GlassCardProps) {
  const { colors } = useTheme();
  const cardStyle = [styles.card, { borderColor: colors.borderCard }, style];

  const content = (
    <>
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: overlayColor ?? colors.glassOverlay },
        ]}
      />
      {children}
    </>
  );

  if (Platform.OS === "ios") {
    return (
      <BlurView intensity={25} tint={colors.blurTint} style={cardStyle}>
        {content}
      </BlurView>
    );
  }

  return (
    <View style={cardStyle}>
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: colors.glassAndroidFallback },
        ]}
      />
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
  },
});
