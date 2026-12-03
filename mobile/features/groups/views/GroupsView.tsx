import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import ScreenBackground from "@/components/ui/ScreenBackground";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Header from "@/features/layout/components/Header";
import { GroupsPageSkeleton } from "@/features/groups/components/GroupsPageSkeleton";
import { useTheme } from "@/features/theme/useTheme";
import { Plus, Users } from "lucide-react-native";

import { UserDetail } from "@/features/auth/dto/user.dto";
import { TFunction } from "i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GroupsList } from "../components/GroupsList";
import { GroupsSummary } from "../components/GroupsSummary";
import { GroupBase } from "../dto/group.dto";
import { GroupsSummaryItem } from "../hooks/useGroupsScreen";

type Props = {
  t: TFunction;
  groups: GroupBase[];
  loading: boolean;
  hasGroups: boolean;
  summaryItems: GroupsSummaryItem[];
  uniqueMembersCount: number;
  loggedUser: UserDetail | null;
  onSelectGroup: (g: GroupBase) => void;
  onAddGroup: () => void;
};

export const GroupsView = ({
  t,
  groups,
  loading,
  hasGroups,
  summaryItems,
  uniqueMembersCount,
  loggedUser,
  onSelectGroup,
  onAddGroup,
}: Props) => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.container,
        {
          paddingBottom: insets.bottom + 60,
          backgroundColor: colors.containerBg,
        },
      ]}
    >
      <ScreenBackground />

      <Header title={t("pages.groups.title")} />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={!hasGroups && styles.scrollViewEmpty}
      >
        {loading ? (
          <View style={styles.sectionContainer}>
            <GroupsPageSkeleton />
          </View>
        ) : hasGroups ? (
          <View style={styles.sectionContainer}>
            <GroupsSummary
              items={summaryItems}
              currency={loggedUser?.currency?.symbol ?? "€"}
            />

            {uniqueMembersCount > 0 && (
              <View style={styles.socialSubtitleContainer}>
                <Users size={14} color={colors.primary} />
                <Text
                  style={[
                    styles.socialSubtitle,
                    { color: colors.textSecondary },
                  ]}
                >
                  {t("pages.groups.socialSubtitle", {
                    count: uniqueMembersCount,
                  })}
                </Text>
              </View>
            )}

            <GroupsList
              groups={groups}
              currency={loggedUser?.currency?.symbol ?? "€"}
              onSelectGroup={onSelectGroup}
            />
          </View>
        ) : (
          <EmptyState
            title={t("pages.groups.emptyState.title")}
            description={t("pages.groups.emptyState.subtitle")}
            illustration={require("../../../assets/illustrations/ill-group-4.png")}
          />
        )}
      </ScrollView>

      <View
        style={[styles.fabContainer, { paddingBottom: insets.bottom + 55 }]}
      >
        <Button
          variant="fabGlass"
          onPress={onAddGroup}
          icon={<Plus size={28} color="white" />}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: { flex: 1, marginTop: 8 },
  scrollViewEmpty: {
    flexGrow: 1,
    justifyContent: "center",
  },
  socialSubtitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  socialSubtitle: {
    fontSize: 13,
    fontWeight: "600",
  },
  fabContainer: {
    position: "absolute",
    right: 22,
    bottom: 24,
    zIndex: 1000,
    opacity: 0.9,
  },
  sectionContainer: {
    display: "flex",
    flexDirection: "column",
    marginHorizontal: 20,
    marginVertical: 10,
    gap: 20,
  },
});
