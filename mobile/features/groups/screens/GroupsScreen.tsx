import React from "react";
import { useGroupsActions } from "../hooks/useGroupsActions";
import { useGroupsScreen } from "../hooks/useGroupsScreen";
import { GroupsView } from "../views/GroupsView";

export default function GroupsScreen() {
  const screen = useGroupsScreen();
  const actions = useGroupsActions({
    onGroupCreated: screen.onGroupCreated,
  });

  return (
    <GroupsView
      t={screen.t}
      groups={screen.groups}
      loading={screen.loading}
      hasGroups={screen.hasGroups}
      summaryItems={screen.summaryItems}
      uniqueMembersCount={screen.uniqueMembersCount}
      loggedUser={screen.loggedUser}
      onSelectGroup={screen.selectGroup}
      onAddGroup={actions.handleAddGroup}
    />
  );
}
