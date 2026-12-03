import { useTheme } from "@/features/theme/useTheme";
import { Search } from "lucide-react-native";
import React from "react";
import { StyleSheet, Text, TextInput, View, ViewStyle } from "react-native";

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  style?: ViewStyle;
  label?: string;
}

export default function SearchBar({
  value,
  onChangeText,
  placeholder = "Cerca...",
  style,
  label,
}: SearchBarProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, style]}>
      {label && (
        <Text style={[styles.label, { color: colors.primaryMuted }]}>
          {label}
        </Text>
      )}

      <View style={styles.searchContainer}>
        <View
          style={[
            styles.searchInputWrapper,
            {
              backgroundColor: colors.searchBg,
              borderColor: colors.searchBorder,
            },
          ]}
        >
          <Search size={18} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.searchText }]}
            placeholder={placeholder}
            value={value}
            onChangeText={onChangeText}
            placeholderTextColor={colors.searchPlaceholder}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    display: "flex",
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  searchContainer: {
    position: "relative",
  },
  searchInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderWidth: 1.5,
    height: 50,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    marginLeft: 12,
    padding: 10,
    fontWeight: "500",
  },
});
