import { Check, FileText, Trash2 } from "lucide-react-native";
import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import AmountInput from "@/components/ui/AmountInput";
import Button from "@/components/ui/Button";
import DatePicker from "@/components/ui/DatePicker";
import { FormFooter } from "@/components/ui/FormFooter";
import FormKeyboardScreen from "@/components/ui/FormKeyboardScreen";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import InputField from "@/components/ui/InputField";
import { RecurringStatusBadge } from "@/components/ui/RecurringStatusBadge";
import CategorySelector from "@/features/expenses/components/CategorySelector";
import { useTheme } from "@/features/theme/useTheme";

import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { useBudgets } from "@/features/budgets/hooks/useBudgets";
import { useWallet } from "@/features/wallets/hooks/useWallet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import RecurrenceSelector, {
  RecurrenceValue,
} from "@/features/expenses/components/RecurrenceSelector";
import type { RecurrenceFrequency } from "@/features/expenses/dto/recurring-transaction.dto";
import {
  createExpenseSchema,
  createRecurringTransactionSchema,
  MAX_TEXT_LENGTH,
  updateExpenseSchema,
} from "@fleexo/shared";
import type {
  CreateExpenseRequest,
  CreateRecurringTransactionRequest,
  UpdateExpenseRequest,
} from "@fleexo/shared";
import { ExpenseBase } from "../dto/expenses.dto";
import { useCreateExpense } from "../hooks/useCreateExpense";
import { useCreateRecurringTransaction } from "../hooks/useCreateRecurringTransaction";
import { useDeleteExpense } from "../hooks/useDeleteExpense";
import { useExpenseCategories } from "../hooks/useExpenseCategories";
import { useUpdateExpense } from "../hooks/useUpdateExpense";
import { useRecurrenceChangeGuard } from "../hooks/useRecurrenceChangeGuard";
import { confirmDelete } from "@/utils/confirmDelete";
import { parseDecimalAmount, formatAmountForEdit } from "@/utils/amount";
import { parseDateOnly, toDateOnly } from "@/utils/date";
import { useSchemaValid } from "@/hooks/useSchemaValid";

interface TransactionFormProps {
  isIncome: boolean;
  initialData?: ExpenseBase;
  mode?: "create" | "edit";
  /** Shows the transaction read-only: no field or action is available. */
  disabled?: boolean;
  onSave: () => void;
}

const isDateInBudgetRange = (
  date: Date,
  startDate?: string | Date | null,
  endDate?: string | Date | null,
): boolean => {
  if (!startDate || !endDate) return true;
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);
  return d >= start && d <= end;
};

/** Create/edit form shared by expenses and incomes; only expenses have budgets. */
export default function TransactionForm({
  isIncome,
  initialData,
  mode = "create",
  disabled = false,
  onSave,
}: TransactionFormProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const user = useAuthStore((state) => state.user);
  const insets = useSafeAreaInsets();

  const { expenseCategories, reload: reloadExpenseCategories } =
    useExpenseCategories();
  const { selectedWallet } = useWallet();
  const { createExpense, loading: createLoading } = useCreateExpense();
  const { updateExpense, loading: updateLoading } = useUpdateExpense();
  const { deleteExpense, loading: deleteLoading } = useDeleteExpense();
  const { createRecurringTransaction, loading: createRecurringLoading } =
    useCreateRecurringTransaction();
  const { budgets } = useBudgets();

  // Only meaningful in create mode: starting a brand new recurring series.
  // An existing transaction's recurrence can no longer be started, changed,
  // paused, or removed from here — see Expenses -> Manage recurring, which
  // is now the single place that touches recurring_transactions once a
  // series already exists.
  const handleRecurrenceChangeGuarded = useRecurrenceChangeGuard();

  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [date, setDate] = useState(new Date());
  const [addToBudget, setAddToBudget] = useState(false);
  const [recurrence, setRecurrence] = useState<RecurrenceValue>("none");

  const relatedBudget = isIncome
    ? undefined
    : budgets.find((b) => b.category?.id === selectedCategory);
  const hasBudget = !!relatedBudget;

  const isDateEligibleForBudget = relatedBudget
    ? isDateInBudgetRange(date, relatedBudget.startDate, relatedBudget.endDate)
    : false;

  const canAddToBudget = hasBudget && isDateEligibleForBudget;

  useEffect(() => {
    if (canAddToBudget && mode === "create") {
      setAddToBudget(true);
    } else if (!canAddToBudget && addToBudget) {
      setAddToBudget(false);
    }
  }, [canAddToBudget, mode]);

  const loadCategories = () =>
    reloadExpenseCategories({
      walletId: selectedWallet?.id,
      income: isIncome,
    });

  useEffect(() => {
    loadCategories();
  }, [selectedWallet?.id, isIncome]);

  useEffect(() => {
    if (
      mode === "create" &&
      !selectedCategory &&
      expenseCategories.length > 0
    ) {
      setSelectedCategory(expenseCategories[0].id);
    }
  }, [expenseCategories, mode]);

  useEffect(() => {
    if (mode === "edit" && initialData) {
      setAmount(formatAmountForEdit(initialData.amount));
      setDescription(initialData.description || "");
      setSelectedCategory(initialData.category?.id || "");
      setDate(initialData.date ? parseDateOnly(initialData.date) : new Date());
      setAddToBudget(!!initialData.budgetId);
    }
  }, [initialData, mode]);

  const handleRecurrenceChange = (value: RecurrenceValue) =>
    handleRecurrenceChangeGuarded(value, setRecurrence);

  const buildDto = useCallback(() => {
    const normalizedAmount = parseDecimalAmount(amount);
    return {
      description,
      amount: normalizedAmount,
      categoryId: selectedCategory,
      // Omitted (not "") when the logged-in user's own currency hasn't
      // loaded yet — the backend treats a present-but-blank currencyId as
      // an explicit (invalid) value, not as "unspecified", and
      // expenses.currency_id has no valid empty state (NOT NULL FK to
      // currencies.id). JSON.stringify drops `undefined` keys entirely, so
      // this line simply leaves currencyId out of the request body.
      currencyId: user?.currency?.id || undefined,
      walletId: selectedWallet?.id,
      date: toDateOnly(date),
      ...(isIncome
        ? { isIncome: true }
        : { budgetId: addToBudget && relatedBudget ? relatedBudget.id : null }),
    };
  }, [
    amount,
    description,
    selectedCategory,
    date,
    selectedWallet?.id,
    user?.currency?.id,
    addToBudget,
    relatedBudget,
    isIncome,
  ]);

  const isEdit = mode === "edit" && !!initialData;

  const buildRecurringDto = (
    frequency: RecurrenceFrequency,
  ): CreateRecurringTransactionRequest => {
    const fields = buildDto();
    return {
      ...fields,
      // Recurring series have no fallback to the owner's currency, so Save
      // stays disabled until it has loaded.
      currencyId: fields.currencyId ?? "",
      frequency,
    };
  };

  // Same rules as the server for the request Save will send.
  const isRecurring = !isEdit && recurrence !== "none";
  const isFormValid = useSchemaValid(
    isEdit
      ? updateExpenseSchema
      : isRecurring
        ? createRecurringTransactionSchema
        : createExpenseSchema,
    isRecurring ? buildRecurringDto(recurrence) : buildDto(),
  );

  const handleSave = async () => {
    try {
      if (isEdit) {
        // Never touches recurring configuration — an existing recurrence
        // can only be edited/paused/resumed/deleted from Expenses ->
        // Manage recurring. The owner is always the signed-in user, so no
        // request sends it.
        const dto: UpdateExpenseRequest = buildDto();
        await updateExpense({ id: initialData.id, dto });
      } else if (recurrence !== "none") {
        await createRecurringTransaction(buildRecurringDto(recurrence));
      } else {
        const dto: CreateExpenseRequest = buildDto();
        await createExpense(dto);
      }
      onSave();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = () => {
    if (!initialData) return;
    confirmDelete({
      title: t("forms.expense.delete.alert.title"),
      message: t("forms.expense.delete.alert.message"),
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      onConfirm: async () => {
        try {
          await deleteExpense(initialData.id);
          onSave();
        } catch (err) {
          console.error(err);
        }
      },
    });
  };

  return (
    <FormKeyboardScreen
      wrapperStyle={{ paddingBottom: insets.bottom + 30 }}
      scrollStyle={styles.container}
      contentContainerStyle={styles.contentContainer}
      footer={
        <FormFooter>
          <Button
            variant="primary"
            icon={<Check size={20} color="#ffffff" />}
            text={t(
              isIncome ? "forms.income.saveButton" : "forms.expense.saveButton",
            )}
            fullWidth
            disabled={
              disabled ||
              createLoading ||
              updateLoading ||
              createRecurringLoading ||
              !isFormValid
            }
            onPress={handleSave}
          />
          {mode === "edit" && (
            <Button
              variant="outline"
              icon={<Trash2 size={18} color={colors.primary} />}
              text={t("common.delete")}
              fullWidth
              disabled={deleteLoading || disabled}
              onPress={handleDelete}
            />
          )}
        </FormFooter>
      }
    >
      <View style={styles.fieldGroup}>
        <CategorySelector
          categories={expenseCategories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          isIncome={isIncome}
          disabled={disabled}
          onCategoryAdded={loadCategories}
        />
      </View>

      {mode === "create" ? (
        <View
          style={[styles.fieldGroup, disabled && styles.fieldGroupDisabled]}
        >
          <RecurrenceSelector
            value={recurrence}
            onChange={handleRecurrenceChange}
            disabled={disabled}
          />
        </View>
      ) : (
        initialData?.recurringStatus && (
          <View style={[styles.fieldGroup, styles.recurringFieldGroup]}>
            <RecurrenceSelector
              value={initialData.recurringFrequency ?? "none"}
              onChange={() => {}}
              disabled
              headerRight={
                <View style={styles.recurringStatusRow}>
                  <RecurringStatusBadge
                    active={initialData.recurringStatus === "active"}
                  />
                  <InfoTooltip
                    align="right"
                    title={
                      initialData.recurringStatus === "active"
                        ? t("forms.recurringManagement.titleActive")
                        : t("forms.recurringManagement.titlePaused")
                    }
                    text={
                      initialData.recurringStatus === "active"
                        ? t("forms.recurringManagement.detailActive")
                        : t("forms.recurringManagement.detailPaused")
                    }
                  />
                </View>
              }
            />
          </View>
        )
      )}

      {canAddToBudget && (
        <View
          style={[styles.fieldGroup, disabled && styles.fieldGroupDisabled]}
        >
          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => setAddToBudget((prev) => !prev)}
            disabled={disabled}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.checkbox,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.inputBorder,
                },
                addToBudget && {
                  backgroundColor: colors.primary,
                  borderColor: colors.primary,
                },
              ]}
            >
              {addToBudget && <Check size={14} color="white" />}
            </View>
            <Text style={[styles.checkboxLabel, { color: colors.textPrimary }]}>
              {t("forms.expense.addToBudget", {
                defaultValue: "Aggiungi al budget",
              })}
            </Text>
            <Text style={[styles.budgetName, { color: colors.primary }]}>
              {relatedBudget?.title}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={[styles.fieldGroup, disabled && styles.fieldGroupDisabled]}>
        <InputField
          icon={
            <FileText
              size={20}
              color={disabled ? colors.textMuted : colors.primaryMuted}
            />
          }
          placeholder={t("forms.expense.description")}
          value={description}
          maxLength={MAX_TEXT_LENGTH}
          onChangeText={setDescription}
          editable={!disabled}
        />
      </View>

      <View style={[styles.fieldGroup, disabled && styles.fieldGroupDisabled]}>
        <DatePicker value={date} onChange={setDate} disabled={disabled} />
      </View>

      <View style={[styles.fieldGroup, disabled && styles.fieldGroupDisabled]}>
        <AmountInput
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          currency={user?.currency?.symbol}
          editable={!disabled}
        />
      </View>
    </FormKeyboardScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 16, backgroundColor: "transparent" },
  contentContainer: { paddingHorizontal: 24, paddingBottom: 32 },
  fieldGroup: { marginBottom: 16 },
  fieldGroupDisabled: {
    opacity: 0.45,
    pointerEvents: "none",
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 4,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxLabel: {
    fontSize: 14,
    fontWeight: "600",
    flex: 1,
  },
  budgetName: {
    fontSize: 12,
    fontWeight: "500",
    opacity: 0.8,
  },
  recurringFieldGroup: {
    // Lets the InfoTooltip's popover — which renders below this row via
    // absolute positioning — paint above the field groups that follow it
    // (Description/Date/Amount), instead of underneath them. zIndex only
    // reorders siblings sharing this same parent, so it has to sit here
    // rather than deeper on the tooltip itself.
    zIndex: 20,
  },
  recurringStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
