import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Check, FileText } from "lucide-react-native";

import AmountInput from "@/components/ui/AmountInput";
import Button from "@/components/ui/Button";
import DatePicker from "@/components/ui/DatePicker";
import { FormFooter } from "@/components/ui/FormFooter";
import FormKeyboardScreen from "@/components/ui/FormKeyboardScreen";
import InputField from "@/components/ui/InputField";
import { useTheme } from "@/features/theme/useTheme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { parseDecimalAmount, formatAmountForEdit } from "@/utils/amount";
import { parseDateOnly, toDateOnly } from "@/utils/date";
import { useSchemaValid } from "@/hooks/useSchemaValid";
import CategorySelector from "./CategorySelector";
import { useExpenseCategories } from "../hooks/useExpenseCategories";
import { useUpdateRecurringTransaction } from "../hooks/useUpdateRecurringTransaction";
import { RecurringTransactionBase } from "../dto/recurring-transaction.dto";
import {
  MAX_TEXT_LENGTH,
  updateRecurringTransactionSchema,
  type UpdateRecurringTransactionRequest,
} from "@fleexo/shared";

interface RecurringTransactionEditFormProps {
  item: RecurringTransactionBase;
  onDone: () => void;
}

/**
 * The edit half of ManageRecurringModal — only fields legitimately safe to
 * change on an *existing* series (description, amount, category, next
 * occurrence date; see UpdateRecurringTransactionRequest (@fleexo/shared) for the exact
 * whitelist the backend accepts). Saving here only ever affects
 * occurrences generated from now on — every expense/income this series
 * already produced is a separate row and is never touched by this update
 * (see RecurringTransactionsService.update).
 */
export function RecurringTransactionEditForm({
  item,
  onDone,
}: RecurringTransactionEditFormProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const { expenseCategories, reload } = useExpenseCategories();
  const { updateRecurringTransaction, loading } =
    useUpdateRecurringTransaction();

  const [description, setDescription] = useState(item.description ?? "");
  const [amount, setAmount] = useState(formatAmountForEdit(item.amount));
  const [categoryId, setCategoryId] = useState(item.categoryId);
  const [date, setDate] = useState(parseDateOnly(item.nextOccurrenceDate));

  useEffect(() => {
    reload({ income: item.isIncome });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dto: UpdateRecurringTransactionRequest = {
    description,
    amount: parseDecimalAmount(amount),
    categoryId,
    date: toDateOnly(date),
  };
  const isValid = useSchemaValid(updateRecurringTransactionSchema, dto);

  const handleSave = async () => {
    try {
      await updateRecurringTransaction({ id: item.id, dto });
      onDone();
    } catch (err) {
      console.error(err);
    }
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
            text={t("common.save")}
            fullWidth
            disabled={loading || !isValid}
            onPress={handleSave}
          />
          <Button
            variant="outline"
            text={t("common.cancel")}
            fullWidth
            disabled={loading}
            onPress={onDone}
          />
        </FormFooter>
      }
    >
      <View style={styles.fieldGroup}>
        <CategorySelector
          categories={expenseCategories}
          selectedCategory={categoryId}
          isIncome={item.isIncome}
          onSelectCategory={setCategoryId}
        />
      </View>

      <View style={styles.fieldGroup}>
        <InputField
          icon={<FileText size={20} color={colors.primaryMuted} />}
          placeholder={t("forms.expense.description")}
          value={description}
          maxLength={MAX_TEXT_LENGTH}
          onChangeText={setDescription}
        />
      </View>

      <View style={styles.fieldGroup}>
        <DatePicker value={date} onChange={setDate} showTodayButton />
      </View>

      <View style={styles.fieldGroup}>
        <AmountInput
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
        />
      </View>
    </FormKeyboardScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 8, backgroundColor: "transparent" },
  contentContainer: { paddingHorizontal: 24, paddingBottom: 32 },
  fieldGroup: { marginBottom: 16 },
});
