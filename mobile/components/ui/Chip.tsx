import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import {
  StyleSheet,
  Text,
  TextStyle,
  TouchableOpacity,
  ViewStyle,
} from "react-native";

interface ChipProps {
  label: string;
  active?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export default function Chip({
  label,
  active = false,
  onPress,
  disabled = false,
  style,
  textStyle,
}: ChipProps) {
  const { colors, isDark } = useTheme();

  const background = active ? colors.chipActiveBg : colors.chipInactiveBg;
  const border = active ? colors.chipActiveBorder : colors.chipInactiveBorder;
  const textColor = active ? "#ffffff" : colors.chipInactiveText;

  return (
    <TouchableOpacity
      style={[
        styles.chip,
        {
          paddingHorizontal: 13,
          paddingVertical: 6,
          backgroundColor: background,
          borderColor: border,
          opacity: disabled ? 0.4 : 1,
          ...(active &&
            isDark && {
              shadowColor: "#a78bfa",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.55,
              shadowRadius: 8,
              elevation: 6,
            }),
        },
        style,
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <Text
        style={[
          {
            fontSize: 10,
            color: textColor,
            fontWeight: active ? "700" : "500",
          },
          textStyle,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    minHeight: 32,
  },
});
