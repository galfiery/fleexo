import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import SegmentedTabs from "./SegmentedTabs";

interface ManagedListProps<TTab extends string, TItem> {
  tabs: { value: TTab; label: string }[];
  tab: TTab;
  onTabChange: (tab: TTab) => void;
  isLoading: boolean;
  items: TItem[];
  emptyText: string;
  renderItem: (item: TItem) => React.ReactNode;
}

/** Body of a "Manage ..." modal: tabs over a loading/empty/populated list. */
export default function ManagedList<TTab extends string, TItem>({
  tabs,
  tab,
  onTabChange,
  isLoading,
  items,
  emptyText,
  renderItem,
}: ManagedListProps<TTab, TItem>) {
  const { colors } = useTheme();

  return (
    <View style={styles.wrapper}>
      <SegmentedTabs
        style={styles.tabs}
        tabs={tabs}
        value={tab}
        onChange={onTabChange}
      />

      <ScrollView
        style={styles.wrapper}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : items.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            {emptyText}
          </Text>
        ) : (
          items.map(renderItem)
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1 },
  tabs: { marginHorizontal: 20, marginTop: 4, marginBottom: 12 },
  contentContainer: { paddingHorizontal: 20, paddingBottom: 16, gap: 12 },
  loading: { marginVertical: 32 },
  emptyText: { textAlign: "center", fontSize: 14, marginVertical: 32 },
});
