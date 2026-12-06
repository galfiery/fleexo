import Button from "@/components/ui/Button";
import EmojiInput from "@/components/ui/EmojiInput";
import { FormFooter } from "@/components/ui/FormFooter";
import IconButton from "@/components/ui/IconButton";
import InputField from "@/components/ui/InputField";
import { EXPENSE_AND_GROUP_COLORS } from "@/features/expense-group/constants/expense-group-colors";
import { useTheme } from "@/features/theme/useTheme";
import { Check, ChevronDown, Plus, Trash2 } from "lucide-react-native";
import React, { useState } from "react";
import { MAX_CATEGORY_TEXT_LENGTH } from "@fleexo/shared";
import { useTranslation } from "react-i18next";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useCategoryBudgetUsage } from "../hooks/useCategoryBudgetUsage";
import { useExpenseCategorySettings } from "../hooks/useExpenseCategoriesSettings";
import { useUpdateExpenseCategorySettings } from "../hooks/useUpdateExpenseCategoriesSettings";
import { ExpenseCategory } from "../types/expense";
import { useRequirePremium } from "@/features/subscription/hooks/useRequirePremium";
import { confirmDelete } from "@/utils/confirmDelete";

interface ExpenseCategorySettingsProps {
  categories: ExpenseCategory[];
  isIncome?: boolean;
  onSave: () => void;
}

export default function ExpenseCategorySettings({
  categories,
  isIncome = false,
  onSave,
}: ExpenseCategorySettingsProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { visibleRows, rows, updateRow, markDeleted, addRow, hasInvalidRows } =
    useExpenseCategorySettings(categories, isIncome);
  const { save, isSaving } = useUpdateExpenseCategorySettings();
  const { categoryIdsWithBudgets } = useCategoryBudgetUsage();
  const { requirePremium } = useRequirePremium();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Whether a row is locked comes straight from the backend (see
  // ExpenseCategoryBase.locked) — it already knows the free quota per kind
  // (0 income / 1 expense) and which of the user's categories rank within
  // it, which isn't something this screen can safely re-derive itself (it
  // isn't even given categories in creation order). A brand-new, unsaved
  // row is never locked — it doesn't have a `locked` flag at all yet.
  const isRowLocked = (row: { locked?: boolean }) => !!row.locked;

  // Mirrors Backend/.../expense-categories.service.ts's FREE_CATEGORY_QUOTA.
  const freeCategoryQuota = isIncome ? 0 : 1;

  const handleSave = () => {
    save(rows, { onSuccess: onSave });
  };

  const handleAddRow = () => {
    // visibleRows already reflects any not-yet-saved adds/deletes in this
    // session, so replacing your one free category (delete + add, unsaved)
    // isn't blocked here even though you're still "at quota" on paper.
    if (visibleRows.length >= freeCategoryQuota && !requirePremium()) return;
    addRow();
  };

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleDelete = (id: string, description: string) => {
    confirmDelete({
      title: t("forms.expenseCategory.alert.title"),
      message: t("forms.expenseCategory.alert.message", { name: description }),
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      onConfirm: () => markDeleted(id),
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoid}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
    >
      <View style={styles.wrapper}>
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.contentContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {visibleRows.map((row) => {
            const isExpanded = expandedId === row.id;
            const hasBudget = categoryIdsWithBudgets.includes(row.id);
            const locked = isRowLocked(row);
            const isDeleteDisabled = hasBudget || locked;

            return (
              <View
                key={row.id}
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                  },
                ]}
              >
                <View style={styles.cardRow}>
                  <EmojiInput
                    value={row.icon}
                    onChangeText={(val) => updateRow(row.id, { icon: val })}
                    maxLength={1}
                    disabled={locked}
                  />
                  <InputField
                    placeholder={t("forms.expenseCategory.name")}
                    value={row.description}
                    maxLength={MAX_CATEGORY_TEXT_LENGTH}
                    onChangeText={(val) =>
                      updateRow(row.id, { description: val })
                    }
                    style={styles.descriptionInput}
                    height={47}
                    disabled={locked}
                    editable={!locked}
                  />
                  <IconButton
                    style={styles.colorToggle}
                    onPress={() => toggleExpand(row.id)}
                    activeOpacity={locked ? 1 : 0.7}
                    disabled={locked}
                    icon={
                      <>
                        <View
                          style={[
                            styles.colorDot,
                            { backgroundColor: row.color },
                          ]}
                        />
                        <ChevronDown
                          size={14}
                          color={colors.textMuted}
                          style={{
                            transform: [
                              { rotate: isExpanded ? "180deg" : "0deg" },
                            ],
                          }}
                        />
                      </>
                    }
                  />
                  <IconButton
                    style={[
                      styles.deleteButton,
                      isDeleteDisabled && styles.deleteButtonDisabled,
                    ]}
                    onPress={() => handleDelete(row.id, row.description)}
                    activeOpacity={isDeleteDisabled ? 1 : 0.7}
                    disabled={isDeleteDisabled}
                    icon={
                      <Trash2
                        size={18}
                        color={isDeleteDisabled ? colors.textMuted : "#ef4444"}
                      />
                    }
                  />
                </View>

                {hasBudget && (
                  <Text
                    style={[styles.budgetHint, { color: colors.textMuted }]}
                  >
                    {t("forms.expenseCategory.usedByBudget")}
                  </Text>
                )}

                {locked && (
                  <TouchableOpacity
                    onPress={() => requirePremium()}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[styles.budgetHint, { color: colors.primary }]}
                    >
                      {t("forms.expenseCategory.premiumLocked")}
                    </Text>
                  </TouchableOpacity>
                )}

                {isExpanded && !locked && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.colorList}
                  >
                    {EXPENSE_AND_GROUP_COLORS.map((c) => (
                      <IconButton
                        key={c}
                        style={[
                          styles.colorItem,
                          { backgroundColor: c },
                          row.color === c && styles.colorItemSelected,
                        ]}
                        onPress={() => {
                          updateRow(row.id, { color: c });
                        }}
                        activeOpacity={0.7}
                        icon={
                          row.color === c && (
                            <Text style={styles.colorCheckmark}>✓</Text>
                          )
                        }
                      />
                    ))}
                  </ScrollView>
                )}
              </View>
            );
          })}

          <TouchableOpacity
            style={[
              styles.addButton,
              { borderColor: colors.border },
              hasInvalidRows && styles.addButtonDisabled,
            ]}
            onPress={handleAddRow}
            disabled={hasInvalidRows}
            activeOpacity={0.7}
          >
            <Plus size={18} color={colors.primary} />
            <Text style={[styles.addButtonText, { color: colors.primary }]}>
              {t("forms.expenseCategory.title")}
            </Text>
          </TouchableOpacity>
        </ScrollView>

        <FormFooter paddingBottom={44}>
          <Button
            variant="primary"
            icon={<Check size={20} color="#ffffff" />}
            text={t("common.save")}
            fullWidth
            disabled={isSaving || hasInvalidRows}
            onPress={handleSave}
          />
        </FormFooter>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoid: { flex: 1 },
  wrapper: { flex: 1 },
  container: { flex: 1, backgroundColor: "transparent" },
  contentContainer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 16,
  },
  card: {
    borderRadius: 14,
    paddingHorizontal: 12,
    marginBottom: 5,
    borderWidth: 1,
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 15,
    marginTop: 10,
  },
  descriptionInput: {
    flex: 1,
    marginTop: 0,
  },
  colorToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 47,
    paddingHorizontal: 6,
  },
  colorDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.2)",
  },
  deleteButton: {
    width: 36,
    height: 47,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: "rgba(239, 68, 68, 0.08)",
  },
  deleteButtonDisabled: {
    backgroundColor: "rgba(148, 163, 184, 0.1)",
  },
  budgetHint: {
    fontSize: 11,
    marginTop: -6,
    marginBottom: 10,
    marginLeft: 2,
  },
  colorList: {
    gap: 8,
    paddingHorizontal: 4,
    marginBottom: 10,
  },
  colorItem: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  colorItemSelected: {
    borderColor: "rgba(255, 255, 255, 0.8)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  colorCheckmark: {
    color: "white",
    fontSize: 11,
    fontWeight: "700",
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: "dashed",
    marginTop: 4,
  },
  addButtonDisabled: {
    opacity: 0.4,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
