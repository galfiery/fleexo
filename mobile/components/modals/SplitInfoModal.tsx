import { UserBase } from "@/features/auth/dto/user.dto";
import {
  getDisplayName,
  getInitials,
} from "@/features/auth/utils/user-display";
import { calculateBalance } from "@/features/expenses/utils/expenses-utils";
import { useTheme } from "@/features/theme/useTheme";
import React from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";

interface SplitInfoModalContentProps {
  splitBetween: UserBase[];
  totalAmount: number;
  paidBy: UserBase;
  currency?: string;
  onCancel: () => void;
  onEdit: () => void;
}

export default function SplitInfoModalContent({
  splitBetween,
  totalAmount,
  paidBy,
  currency = "€",
  onEdit,
}: SplitInfoModalContentProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const perPersonAmount = totalAmount / splitBetween.length;

  return (
    <View style={styles.modalWrapper}>
      {/* Hero total */}
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: colors.selectSearchBg,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.heroLabel, { color: colors.textSecondary }]}>
          {t("modals.splitInfo.totalExpense")}
        </Text>
        <Text style={[styles.heroAmount, { color: colors.textPrimary }]}>
          {currency}
          {calculateBalance(totalAmount, 1)}
        </Text>

        <View
          style={[
            styles.paidByChip,
            { backgroundColor: colors.glassBg, borderColor: colors.borderCard },
          ]}
        >
          <Avatar label={getInitials(paidBy)} size={32} fontSize={12} />
          <Text style={[styles.paidByText, { color: colors.textSecondary }]}>
            {t("common.paidBy")}{" "}
            <Text style={[styles.paidByName, { color: colors.textPrimary }]}>
              {getDisplayName(paidBy, t)}
            </Text>
          </Text>
        </View>
      </View>

      {/* Split list */}
      <View style={styles.splitHeader}>
        <Text
          style={[styles.splitHeaderLabel, { color: colors.textSecondary }]}
        >
          {t("modals.splitInfo.perPerson")}
        </Text>
        <Text style={[styles.splitHeaderValue, { color: colors.primary }]}>
          {currency}
          {calculateBalance(perPersonAmount, 1)} · {splitBetween.length}{" "}
          {t("common.members")}
        </Text>
      </View>

      <ScrollView
        style={styles.membersScroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.membersList}>
          {splitBetween.map((splitUser, index) => {
            const isPayer = splitUser.id === paidBy.id;
            const isLast = index === splitBetween.length - 1;

            return (
              <View
                key={splitUser.id}
                style={[
                  styles.memberRow,
                  !isLast && [
                    styles.memberRowDivider,
                    { borderBottomColor: colors.border },
                  ],
                ]}
              >
                <Avatar
                  label={getInitials(splitUser)}
                  size={32}
                  fontSize={12}
                  style={isPayer && styles.avatarPayer}
                  textStyle={isPayer && styles.avatarTextPayer}
                />

                <Text
                  style={[styles.memberName, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {getDisplayName(splitUser, t)}
                </Text>

                {isPayer && (
                  <View style={styles.payerBadge}>
                    <Text style={styles.payerText}>
                      {t("modals.splitInfo.paid")}
                    </Text>
                  </View>
                )}

                <Text
                  style={[styles.memberAmount, { color: colors.textPrimary }]}
                >
                  {currency}
                  {calculateBalance(perPersonAmount, 1)}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.buttonsContainer}>
        <Button
          variant="primary"
          text={t("forms.expense.editTitle")}
          fullWidth
          onPress={onEdit}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  modalWrapper: {
    flexDirection: "column",
    width: "100%",
    maxHeight: "85%",
    borderRadius: 20,
  },

  heroCard: {
    margin: 16,
    marginBottom: 8,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    paddingVertical: 20,
    paddingHorizontal: 16,
    gap: 12,
  },

  heroLabel: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },

  heroAmount: {
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: 0.3,
  },

  paidByChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },

  paidByText: {
    fontSize: 13,
    fontWeight: "500",
  },

  paidByName: {
    fontWeight: "700",
  },

  splitHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
  },

  splitHeaderLabel: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },

  splitHeaderValue: {
    fontSize: 12,
    fontWeight: "700",
  },

  membersScroll: {
    maxHeight: 320,
  },

  membersList: {
    paddingHorizontal: 20,
  },

  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
  },

  memberRowDivider: {
    borderBottomWidth: 1,
  },

  avatarPayer: {
    borderColor: "rgba(22, 163, 74, 0.35)",
    backgroundColor: "rgba(22, 163, 74, 0.15)",
  },

  avatarTextPayer: {
    color: "#16a34a",
  },

  memberName: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
  },

  payerBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: "rgba(22, 163, 74, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(22, 163, 74, 0.25)",
  },

  payerText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#16a34a",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },

  memberAmount: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.2,
  },

  buttonsContainer: {
    marginTop: 8,
    paddingHorizontal: 18,
    paddingBottom: 8,
  },
});
