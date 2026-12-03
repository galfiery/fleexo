import React from "react";
import {
  StyleProp,
  StyleSheet,
  TouchableOpacity,
  TouchableOpacityProps,
  ViewStyle,
} from "react-native";

interface IconButtonProps {
  icon: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  activeOpacity?: number;
  /** Square dimension. Omit to let the button hug its icon, unsized. */
  size?: number;
  /** Defaults to a full circle (size / 2) when size is set. */
  borderRadius?: number;
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
  hitSlop?: TouchableOpacityProps["hitSlop"];
}

/**
 * The square/circular, centered-icon TouchableOpacity repeated across every
 * header, card, and modal action button in the app. Omitting `size` keeps
 * the original "hug the icon, no background" shape some call sites rely on.
 */
export default function IconButton({
  icon,
  onPress,
  disabled,
  activeOpacity,
  size,
  borderRadius,
  backgroundColor,
  style,
  hitSlop,
}: IconButtonProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={activeOpacity}
      hitSlop={hitSlop}
      style={[
        styles.base,
        size !== undefined && {
          width: size,
          height: size,
          borderRadius: borderRadius ?? size / 2,
        },
        backgroundColor !== undefined && { backgroundColor },
        style,
      ]}
    >
      {icon}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
  },
});
