import GroupCard from "@/features/groups/components/GroupCard";
import React from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GroupBase } from "../dto/group.dto";

type Props = {
  groups: GroupBase[];
  currency: string;
  onSelectGroup: (g: GroupBase) => void;
};

export const GroupsList = ({ groups, currency, onSelectGroup }: Props) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.list, { paddingBottom: insets.bottom + 50 }]}>
      {groups.map((group) => (
        <GroupCard
          key={group.id}
          group={group}
          currency={currency}
          onPress={() => onSelectGroup(group)}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  list: { display: "flex", flexDirection: "column", gap: 16, paddingTop: 8 },
});
