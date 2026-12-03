import { GroupBase } from "@/features/groups/dto/group.dto";
import { Translate } from "@/types/i18n";
import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import { CreateGroupCard } from "./CreateGroupCard";
import { EmptyStateCard } from "./EmptyStateCard";
import { RecentGroupCard } from "./RecentGroupCard";

type Props = {
  t: Translate;
  groups: GroupBase[];
  onSelectGroup: (group: GroupBase) => void;
  onAddGroup: () => void;
};

export function RecentGroupsSlider({
  t,
  groups,
  onSelectGroup,
  onAddGroup,
}: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.sliderContent}
      decelerationRate="fast"
    >
      {groups.length === 0 ? (
        <EmptyStateCard
          width={220}
          illustration={require("../../../assets/illustrations/ill-group-4.png")}
          title={t("pages.overview.noGroups.title")}
          subtitle={t("pages.overview.noGroups.subtitle")}
        />
      ) : (
        groups.map((group) => (
          <RecentGroupCard
            key={group.id}
            group={group}
            onPress={onSelectGroup}
          />
        ))
      )}
      <CreateGroupCard t={t} onPress={onAddGroup} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sliderContent: {
    gap: 12,
    paddingRight: 4,
  },
});
