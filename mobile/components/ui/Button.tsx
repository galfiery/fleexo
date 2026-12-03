import { spacing } from "@/features/theme/spacing";
import { fontSize } from "@/features/theme/typography";
import { useTheme } from "@/features/theme/useTheme";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";

type ButtonVariant = "primary" | "fab" | "fabGlass" | "outline" | "danger";

interface ButtonProps {
  onPress?: () => void;
  icon?: React.ReactNode;
  text?: string;
  variant?: ButtonVariant;
  fullWidth?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  isDanger?: boolean;
}

const Button: React.FC<ButtonProps> = ({
  onPress,
  icon,
  text,
  variant = "primary",
  fullWidth = false,
  disabled = false,
  style,
  textStyle,
  isDanger = false,
}) => {
  const { colors } = useTheme();
  const scaleAnim = React.useRef(new Animated.Value(1)).current;

  const isDark = colors.blurTint === "dark";

  const handlePressIn = () => {
    if (disabled) return;
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
      tension: 150,
      friction: 7,
    }).start();
  };

  const handlePressOut = () => {
    if (disabled) return;
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 150,
      friction: 7,
    }).start();
  };

  const getButtonContent = () => {
    // PRIMARY
    if (variant === "primary" && !disabled) {
      return (
        <View
          style={[
            styles.buttonBase,
            styles.primaryButton,
            { backgroundColor: colors.primary, shadowColor: colors.primary },
            fullWidth && styles.fullWidth,
            style,
          ]}
        >
          {icon && <View style={text && styles.iconWithText}>{icon}</View>}
          {text && (
            <Text style={[styles.textBase, styles.primaryText, textStyle]}>
              {text}
            </Text>
          )}
        </View>
      );
    }

    // FAB (solo dark override)
    if (variant === "fab") {
      return (
        <LinearGradient
          colors={
            isDark
              ? [colors.primary, colors.primaryLight, colors.primaryMuted]
              : ["#8b5cf6", "#af93f0", "#6366f1"]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.buttonBase,
            styles.fabButton,
            { shadowColor: colors.primaryLight },
            style,
          ]}
        >
          {icon}
        </LinearGradient>
      );
    }

    // FAB GLASS
    if (variant === "fabGlass") {
      return (
        <View
          style={[
            styles.buttonBase,
            styles.fabButton,
            styles.fabGlassButton,
            isDark && {
              backgroundColor: colors.glassBg,
              borderColor: colors.border,
            },
            style,
          ]}
        >
          {icon}
        </View>
      );
    }

    // DANGER
    if (variant === "danger") {
      return (
        <View
          style={[
            styles.buttonBase,
            styles.dangerButton,
            isDanger && styles.dangerDeleteButton,
            isDark && {
              backgroundColor: colors.inputBg,
              borderColor: colors.inputBorder,
            },
            fullWidth && styles.fullWidth,
            style,
          ]}
        >
          {icon && <View style={styles.dangerIconContainer}>{icon}</View>}
          {text && (
            <Text
              style={[
                styles.textBase,
                styles.dangerText,
                { color: colors.error },
                isDanger && styles.dangerDeleteText,
                textStyle,
              ]}
            >
              {text}
            </Text>
          )}
        </View>
      );
    }

    // OUTLINE & DISABLED
    return (
      <View
        style={[
          styles.buttonBase,
          variant === "outline" &&
            (!isDark
              ? styles.outlineButton
              : [styles.outlineButton, { borderColor: colors.border }]),
          disabled &&
            (isDark
              ? [
                  styles.disabledButton,
                  {
                    backgroundColor: colors.inputBgDisabled,
                    borderColor: colors.inputBorderDisabled,
                  },
                ]
              : styles.disabledButton),
          fullWidth && styles.fullWidth,
          style,
        ]}
      >
        {icon && <View style={text && styles.iconWithText}>{icon}</View>}
        {text && (
          <Text
            style={[
              styles.textBase,
              variant === "outline" &&
                (isDark ? { color: colors.primary } : styles.outlineText),
              disabled &&
                (isDark
                  ? { color: colors.inputTextDisabled }
                  : styles.disabledText),
              textStyle,
            ]}
          >
            {text}
          </Text>
        )}
      </View>
    );
  };

  return (
    <Animated.View
      style={[
        fullWidth && styles.fullWidth,
        !disabled && { transform: [{ scale: scaleAnim }] },
      ]}
    >
      <TouchableOpacity
        disabled={disabled}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        style={fullWidth && styles.fullWidth}
      >
        {getButtonContent()}
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  buttonBase: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },

  textBase: {
    fontSize: fontSize.lg,
    fontWeight: "700",
    letterSpacing: 0.5,
  },

  primaryButton: {
    paddingVertical: 18,
    paddingHorizontal: 36,
    borderRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },

  primaryText: {
    color: "#ffffff",
    fontSize: 17,
    fontWeight: "700",
  },

  fabButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 12,
    borderWidth: 1,
    borderColor: "rgba(139, 92, 246, 0.3)",
  },

  fabGlassButton: {
    backgroundColor: "rgba(139, 92, 246, 0.70)",
    borderColor: "rgba(139, 92, 246, 0.5)",
  },

  outlineButton: {
    backgroundColor: "transparent",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "rgba(139, 92, 246, 0.4)",
  },

  outlineText: {
    color: "#7C3AED",
    fontSize: 17,
    fontWeight: "500",
  },

  dangerButton: {
    backgroundColor: "rgba(255, 255, 255, 0.45)",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "rgba(239, 68, 68, 0.2)",
  },

  dangerDeleteButton: {
    backgroundColor: "rgba(254, 242, 242, 0.6)",
    borderColor: "rgba(239, 68, 68, 0.3)",
  },

  dangerIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },

  dangerText: {
    fontSize: fontSize.lg,
    fontWeight: "600",
    flex: 1,
    textAlign: "left",
  },

  dangerDeleteText: {
    color: "#dc2626",
  },

  disabledButton: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingVertical: 18,
    paddingHorizontal: 36,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "rgba(139, 92, 246, 0.1)",
    opacity: 0.55,
  },

  disabledText: {
    color: "rgba(80, 60, 120, 0.35)",
    fontSize: 17,
    fontWeight: "600",
  },

  fullWidth: {
    width: "100%",
  },

  iconWithText: {
    marginRight: 12,
  },
});

export default Button;
