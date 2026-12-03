import Avatar from "@/components/ui/Avatar";
import { UserBase } from "@/features/auth/dto/user.dto";
import {
  getDisplayName,
  getInitials,
  isDeletedUser,
} from "@/features/auth/utils/user-display";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { useTranslation } from "react-i18next";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface PaidBySelectorProps {
  members: UserBase[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export default function PaidBySelector({
  members,
  selectedId,
  onSelect,
}: PaidBySelectorProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionLabel, { color: colors.primaryMuted }]}>
        {t("common.paidBy")}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.paidByContainer}
      >
        {members?.map((member) => {
          const isSelected = selectedId === member.id;
          return (
            <TouchableOpacity
              key={member.id}
              style={[
                styles.paidByItem,
                {
                  backgroundColor: isSelected
                    ? colors.primary + "33"
                    : colors.chipInactiveBg,
                  borderColor: isSelected
                    ? colors.primary + "66"
                    : colors.chipInactiveBorder,
                },
              ]}
              onPress={() => onSelect(member.id)}
              activeOpacity={0.7}
            >
              <Avatar
                label={getInitials(member)}
                size={46}
                fontSize={18}
                style={[
                  styles.paidByAvatar,
                  {
                    backgroundColor: isSelected
                      ? colors.primary + "40"
                      : colors.primary + "1A",
                    borderColor: isSelected
                      ? colors.primary + "80"
                      : colors.primary + "2E",
                  },
                ]}
                textStyle={{
                  color: isSelected ? colors.primary : colors.textMuted,
                }}
              />
              <Text
                style={[
                  styles.paidByName,
                  {
                    color: isSelected ? colors.primary : colors.textSecondary,
                    fontWeight: isSelected ? "700" : "600",
                  },
                ]}
              >
                {isDeletedUser(member)
                  ? getDisplayName(member, t)
                  : member.alias || member.firstName}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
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
  paidByContainer: {
    gap: 10,
  },
  paidByItem: {
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    width: 90,
  },
  paidByAvatar: {
    borderRadius: 12,
    marginBottom: 8,
  },
  paidByName: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
});
