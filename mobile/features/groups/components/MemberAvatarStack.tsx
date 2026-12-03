import Avatar from "@/components/ui/Avatar";
import { UserBase } from "@/features/auth/dto/user.dto";
import { getInitials } from "@/features/auth/utils/user-display";
import React from "react";
import { StyleSheet, View } from "react-native";

type Props = {
  members: UserBase[];
  max?: number;
  size?: number;
};

export function MemberAvatarStack({ members, max = 4, size = 28 }: Props) {
  const visibleMembers = members.slice(0, max);
  const extraCount = members.length - visibleMembers.length;
  const overlap = -Math.round(size * 0.32);

  return (
    <View style={styles.row}>
      {visibleMembers.map((member, index) => (
        <Avatar
          key={member.id}
          label={getInitials(member)}
          size={size}
          fontSize={size * 0.36}
          style={{
            marginLeft: index === 0 ? 0 : overlap,
            zIndex: visibleMembers.length - index,
          }}
        />
      ))}

      {extraCount > 0 && (
        <Avatar
          label={`+${extraCount}`}
          size={size}
          fontSize={size * 0.32}
          style={{ marginLeft: overlap }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
});
