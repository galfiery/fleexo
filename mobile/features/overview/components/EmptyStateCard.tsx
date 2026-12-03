import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import {
  Image,
  ImageSourcePropType,
  StyleSheet,
  Text,
  View,
} from "react-native";

type Props = {
  illustration: ImageSourcePropType;
  title: string;
  subtitle: string;
  width?: number;
};

export function EmptyStateCard({
  illustration,
  title,
  subtitle,
  width,
}: Props) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.card,
        width ? { width } : styles.cardFullWidth,
        { backgroundColor: colors.glassBg, borderColor: colors.borderCard },
      ]}
    >
      <Image source={illustration} style={styles.illustration} />
      <Text
        style={[styles.title, { color: colors.textPrimary }]}
        numberOfLines={1}
      >
        {title}
      </Text>
      <Text
        style={[styles.subtitle, { color: colors.textSecondary }]}
        numberOfLines={2}
      >
        {subtitle}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
    paddingHorizontal: 16,
    gap: 4,
  },
  cardFullWidth: {
    width: "100%",
  },
  illustration: {
    width: 52,
    height: 52,
    resizeMode: "contain",
    marginBottom: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 16,
  },
});
