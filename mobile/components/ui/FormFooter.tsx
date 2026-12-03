import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { StyleSheet, View, ViewProps } from "react-native";

interface FormFooterProps extends ViewProps {
  children: React.ReactNode;
  paddingTop?: number;
  paddingBottom?: number;
}

export function FormFooter({
  children,
  paddingTop = 12,
  paddingBottom,
  style,
  ...props
}: FormFooterProps) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.footer,
        { borderTopColor: colors.border, paddingTop, paddingBottom },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    paddingHorizontal: 24,
    borderTopWidth: 1,
    gap: 12,
  },
});
