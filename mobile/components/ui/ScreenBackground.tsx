import { useTheme } from "@/features/theme/useTheme";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { StyleSheet } from "react-native";

/** The app's themed gradient, filling its parent. Render it as first child. */
export default function ScreenBackground() {
  const { colors } = useTheme();

  return (
    <LinearGradient
      colors={colors.backgroundGradient}
      locations={colors.backgroundGradientLocations}
      start={colors.backgroundGradientStart}
      end={colors.backgroundGradientEnd}
      style={StyleSheet.absoluteFill}
    />
  );
}
