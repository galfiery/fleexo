import { create } from "zustand";
import { GroupBase } from "../dto/group.dto";

interface GroupsState {
  selectedGroup: GroupBase | undefined;
  setSelectedGroup: (group: GroupBase) => void;
  clearSelectedGroup: () => void;
}

export const useGroupsStore = create<GroupsState>((set) => ({
  selectedGroup: undefined,
  setSelectedGroup: (group) => set({ selectedGroup: group }),
  clearSelectedGroup: () => set({ selectedGroup: undefined }),
}));
