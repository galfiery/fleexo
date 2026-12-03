import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import {
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";

interface SegmentedTabsProps<T extends string> {
  tabs: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Outer spacing, owned by the caller. */
  style?: StyleProp<ViewStyle>;
}

export default function SegmentedTabs<T extends string>({
  tabs,
  value,
  onChange,
  style,
}: SegmentedTabsProps<T>) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.tabBarContainerBg,
          borderColor: colors.tabBarContainerBorder,
        },
        style,
      ]}
    >
      {tabs.map((tab) => {
        const isActive = tab.value === value;

        return (
          <TouchableOpacity
            key={tab.value}
            style={[
              styles.tab,
              isActive && [
                styles.tabActive,
                { backgroundColor: colors.tabActiveBg },
              ],
            ]}
            onPress={() => onChange(tab.value)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.tabText,
                {
                  color: isActive
                    ? colors.tabActiveText
                    : colors.tabInactiveText,
                },
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  tabActive: {
    shadowColor: "#7C3AED",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
});
