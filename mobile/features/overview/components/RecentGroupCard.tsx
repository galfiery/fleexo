import GlassCard from "@/components/ui/GlassCard";
import { MemberAvatarStack } from "@/features/groups/components/MemberAvatarStack";
import { GroupBase } from "@/features/groups/dto/group.dto";
import { useTheme } from "@/features/theme/useTheme";
import { ChevronRight, Users } from "lucide-react-native";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const MAX_BADGES = 3;

type Props = {
  group: GroupBase;
  onPress: (group: GroupBase) => void;
};

export function RecentGroupCard({ group, onPress }: Props) {
  const { colors } = useTheme();
  const members = group.members ?? [];

  return (
    <TouchableOpacity
      style={styles.cardWrapper}
      onPress={() => onPress(group)}
      activeOpacity={0.8}
    >
      <GlassCard style={styles.card}>
        <View style={[styles.accentStripe, { backgroundColor: group.color }]} />

        <View style={styles.header}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: group.color + "33" },
            ]}
          >
            <Text style={styles.icon}>{group.icon}</Text>
          </View>

          <View
            style={[
              styles.chevronContainer,
              { backgroundColor: colors.headerActionBg },
            ]}
          >
            <ChevronRight size={16} color={colors.textMuted} />
          </View>
        </View>

        <Text
          style={[styles.name, { color: colors.textPrimary }]}
          numberOfLines={1}
        >
          {group.name}
        </Text>

        <View style={styles.footer}>
          <MemberAvatarStack members={members} max={MAX_BADGES} size={26} />

          <View style={styles.memberCount}>
            <Users size={12} color={colors.textSecondary} />
            <Text
              style={[styles.memberCountText, { color: colors.textSecondary }]}
            >
              {members.length}
            </Text>
          </View>
        </View>
      </GlassCard>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  cardWrapper: {
    width: 200,
    borderRadius: 18,
    shadowColor: "#A855F7",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  card: {
    borderRadius: 18,
    padding: 16,
    paddingLeft: 20,
    gap: 14,
  },
  accentStripe: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    fontSize: 18,
  },
  chevronContainer: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  memberCount: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  memberCountText: {
    fontSize: 11,
    fontWeight: "600",
  },
});
