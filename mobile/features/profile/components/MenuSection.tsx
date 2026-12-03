import GlassCard from "@/components/ui/GlassCard";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import MenuItem, { MenuItemData } from "./MenuItem";

interface MenuSectionProps {
  title: string;
  items: MenuItemData[];
}

export default function MenuSection({ title, items }: MenuSectionProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        {title}
      </Text>

      <GlassCard>
        {items.map((item, index) => (
          <MenuItem
            key={index}
            item={item}
            isLast={index === items.length - 1}
          />
        ))}
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingTop: 16,
  },

  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
});
