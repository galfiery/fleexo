import Avatar from "@/components/ui/Avatar";
import { UserBase } from "@/features/auth/dto/user.dto";
import {
  getDisplayName,
  getInitials,
} from "@/features/auth/utils/user-display";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { calculateBalance } from "../utils/expenses-utils";

interface MemberSelectorProps {
  members: UserBase[];
  selectedIds: string[];
  currency: string;
  onToggle: (id: string) => void;
  totalAmount?: string;
  showShare?: boolean;
}

export default function MemberSelector({
  members,
  selectedIds,
  currency = "€",
  onToggle,
  totalAmount = "0",
  showShare = true,
}: MemberSelectorProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const calculateShare = () => {
    return calculateBalance(
      totalAmount as unknown as number,
      selectedIds.length,
    );
  };

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionLabel, { color: colors.primaryMuted }]}>
        {t("common.splitBetween")} ({selectedIds.length}/{members.length})
      </Text>
      <View style={styles.membersContainer}>
        {members.map((member) => {
          const isSelected = selectedIds.includes(member.id);
          return (
            <TouchableOpacity
              key={member.id}
              style={[
                styles.memberItem,
                {
                  backgroundColor: isSelected
                    ? colors.primary + "33"
                    : colors.chipInactiveBg,
                  borderColor: isSelected
                    ? colors.primary + "66"
                    : colors.chipInactiveBorder,
                },
              ]}
              onPress={() => onToggle(member.id)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.memberCheckbox,
                  {
                    backgroundColor: isSelected
                      ? colors.primary + "B3"
                      : colors.inputBg,
                    borderColor: isSelected
                      ? colors.primary + "CC"
                      : colors.border,
                  },
                ]}
              >
                {isSelected && <Text style={styles.checkmark}>✓</Text>}
              </View>

              <Avatar
                label={getInitials(member)}
                size={38}
                fontSize={15}
                style={[
                  styles.memberAvatar,
                  {
                    backgroundColor: colors.primary + "26",
                    borderColor: colors.primary + "40",
                  },
                ]}
                textStyle={{ color: colors.primary }}
              />

              <View style={styles.memberInfo}>
                <Text
                  style={[styles.memberName, { color: colors.textPrimary }]}
                >
                  {getDisplayName(member, t)}
                </Text>
              </View>

              {isSelected && showShare && (
                <Text style={[styles.memberShare, { color: colors.primary }]}>
                  {currency} {calculateShare()}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  membersContainer: {
    gap: 8,
  },
  memberItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  memberCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    marginRight: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  checkmark: {
    color: "white",
    fontSize: 13,
    fontWeight: "700",
  },
  memberAvatar: {
    borderRadius: 10,
    marginRight: 12,
  },
  memberInfo: {
    flex: 1,
    justifyContent: "center",
  },
  memberName: {
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: 0.1,
  },
  memberShare: {
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
});
