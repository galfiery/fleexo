import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { useGroups } from "./useGroups";

export type GroupsSummaryItem = {
  label: string;
  value: number;
  positive: boolean;
  type: "receive" | "owe";
};

export function useGroupsScreen() {
  const { t } = useTranslation();
  const loggedUser = useAuthStore((state) => state.user);

  const {
    groups,
    loading,
    selectGroup,
    clearSelectedGroup,
    reload: reloadOverview,
  } = useGroups();

  const [activeFilter] = useState<"active" | "archived">("active");

  const hasGroups = groups.length > 0;

  useFocusEffect(
    useCallback(() => {
      clearSelectedGroup();
      reloadOverview();
    }, []),
  );

  const summaryItems: GroupsSummaryItem[] = useMemo(
    () => [
      {
        label: t("cards.summaryCard.toReceive"),
        value: groups
          .filter((g) => g.type === "receive")
          .reduce((sum, g) => sum + g.userCredit, 0),
        positive: true,
        type: "receive",
      },
      {
        label: t("cards.summaryCard.toGive"),
        value: groups
          .filter((g) => g.type === "owe")
          .reduce((sum, g) => sum + Math.abs(g.userCredit), 0),
        positive: false,
        type: "owe",
      },
    ],
    [groups, t],
  );

  const onGroupCreated = useCallback(() => {
    reloadOverview();
  }, []);

  const uniqueMembersCount = useMemo(() => {
    const ids = new Set<string>();
    groups.forEach((group) => {
      group.members?.forEach((member) => {
        if (member.id !== loggedUser?.id) ids.add(member.id);
      });
    });
    return ids.size;
  }, [groups, loggedUser]);

  return {
    t,
    loggedUser,
    groups,
    loading,
    hasGroups,
    activeFilter,
    summaryItems,
    uniqueMembersCount,
    selectGroup,
    onGroupCreated,
  };
}
