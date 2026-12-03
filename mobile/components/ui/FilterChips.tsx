import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import Chip from "./Chip";

export interface Filter<T> {
  id: string;
  label: string;
  value: T;
}

interface FilterChipsProps<T> {
  filters: Filter<T>[];
  activeFilter: T;
  onFilterChange: (filter: T) => void;
}

export const FilterChips = <T,>({
  filters,
  activeFilter,
  onFilterChange,
}: FilterChipsProps<T>) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      {filters.map((filter) => {
        const key = filter.id;
        const label = filter.label;
        const value = filter.value;
        const isActive = activeFilter === value;

        return (
          <Chip
            key={key}
            label={label}
            active={isActive}
            onPress={() => onFilterChange(value)}
          />
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    maxHeight: 40,
    minHeight: 35,
  },
  content: {
    gap: 8,
  },
});
