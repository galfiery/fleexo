import { useTheme } from "@/features/theme/useTheme";
import { ReactNode } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

interface AuthCardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export default function AuthCard({ children, style }: AuthCardProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.glassBg,
          borderColor: colors.borderCard,
          shadowColor: colors.primaryLight,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 32,
    elevation: 14,
    padding: 24,
  },
});
