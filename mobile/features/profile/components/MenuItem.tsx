import { useTheme } from "@/features/theme/useTheme";
import { ChevronRight } from "lucide-react-native";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export interface MenuItemData {
  icon: React.ComponentType<any>;
  label: string;
  value?: string;
  onPress: () => void;
}

interface MenuItemProps {
  item: MenuItemData;
  isLast?: boolean;
}

export default function MenuItem({ item, isLast }: MenuItemProps) {
  const { colors } = useTheme();
  const Icon = item.icon;

  return (
    <>
      <TouchableOpacity
        style={styles.menuItem}
        onPress={item.onPress}
        activeOpacity={0.7}
      >
        <View style={styles.menuItemLeft}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: colors.primary + "1F" }, // leggero tint
            ]}
          >
            <Icon size={20} color={colors.primary} />
          </View>

          <Text style={[styles.menuItemLabel, { color: colors.textPrimary }]}>
            {item.label}
          </Text>
        </View>

        <View style={styles.menuItemRight}>
          {item.value && (
            <Text
              style={[styles.menuItemValue, { color: colors.textSecondary }]}
            >
              {item.value}
            </Text>
          )}

          <ChevronRight size={18} color={colors.textMuted} />
        </View>
      </TouchableOpacity>

      {!isLast && (
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  menuItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 56,
  },

  menuItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  menuItemLabel: {
    fontSize: 16,
    fontWeight: "500",
    flex: 1,
    letterSpacing: 0.1,
  },

  menuItemRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  menuItemValue: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.2,
  },

  divider: {
    height: 1,
    marginLeft: 64,
  },
});
