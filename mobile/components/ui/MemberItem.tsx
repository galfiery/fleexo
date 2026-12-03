import { UserBase } from "@/features/auth/dto/user.dto";
import {
  getDisplayName,
  getInitials,
} from "@/features/auth/utils/user-display";
import { GroupMember } from "@/features/groups/dto/group-overview.dto";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import Avatar from "./Avatar";

interface MemberItemProps {
  member: UserBase | GroupMember;
  rightContent?: React.ReactNode;
  isLast?: boolean;
}

export default function MemberItem({
  member,
  rightContent,
  isLast = false,
}: MemberItemProps) {
  const { t } = useTranslation();

  return (
    <View style={[styles.container, isLast && styles.containerLast]}>
      <Avatar
        label={getInitials(member)}
        size={44}
        fontSize={16}
        style={styles.avatar}
      />
      <View style={styles.info}>
        <Text style={styles.name}>{getDisplayName(member, t)}</Text>
      </View>
      {rightContent && <View style={styles.rightContent}>{rightContent}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(168, 85, 247, 0.1)",
  },
  containerLast: {
    borderBottomWidth: 0,
  },
  avatar: {
    borderRadius: 12,
    marginRight: 12,
  },
  info: {
    flex: 1,
    justifyContent: "center",
  },
  name: {
    fontSize: 15,
    fontWeight: "600",
    color: "#3B1F6A",
    letterSpacing: 0.1,
  },
  rightContent: {
    marginLeft: 12,
  },
});
