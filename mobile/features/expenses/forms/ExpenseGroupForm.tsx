import { Check, FileText, Trash2 } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";

import AmountInput from "@/components/ui/AmountInput";
import Button from "@/components/ui/Button";
import DatePicker from "@/components/ui/DatePicker";
import { FormFooter } from "@/components/ui/FormFooter";
import FormKeyboardScreen from "@/components/ui/FormKeyboardScreen";
import InputField from "@/components/ui/InputField";
import { confirmDelete } from "@/utils/confirmDelete";
import { parseDecimalAmount, formatAmountForEdit } from "@/utils/amount";
import { parseDateOnly, toDateOnly } from "@/utils/date";

import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import CategorySelector from "@/features/expenses/components/CategorySelector";
import MemberSelector from "@/features/expenses/components/MemberSelector";
import PaidBySelector from "@/features/expenses/forms/form-fields/PaidBySelector";

import { useCreateExpenseGroup } from "@/features/group-detail/hooks/useCreateExpenseGroup";
import { useGroupUsers } from "@/features/group-detail/hooks/useGroupUsers";
import { useUpdateExpenseGroup } from "@/features/group-detail/hooks/useUpdateExpenseGroup";

import { useDeleteExpenseGroup } from "@/features/group-detail/hooks/useDeleteExpenseGroup";
import { useGroups } from "@/features/groups/hooks/useGroups";
import { useTheme } from "@/features/theme/useTheme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CreateExpenseGroupRequestDto } from "../dto/create-expense-group.dto";
import { ExpenseGroupDetail } from "../dto/expenses.dto";
import { UpdateExpenseGroupRequestDto } from "../dto/update-expense-group.dto";
import { useExpenseCategories } from "../hooks/useExpenseCategories";

interface ExpenseGroupFormProps {
  onSave: () => void;
  onCancel: () => void;
  initialData?: ExpenseGroupDetail;
  mode?: "create" | "edit";
}

export default function ExpenseGroupForm({
  onSave,
  initialData,
  mode = "create",
}: ExpenseGroupFormProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { selectedGroup } = useGroups();
  const loggedUser = useAuthStore((state) => state.user);
  const insets = useSafeAreaInsets();

  const { groupUsers } = useGroupUsers(selectedGroup?.id);
  const { expenseCategories, reload: reloadExpenseCategories } =
    useExpenseCategories();

  const { createExpenseGroup, loading: createLoading } =
    useCreateExpenseGroup();
  const { updateExpenseGroup, loading: updateLoading } =
    useUpdateExpenseGroup();
  const { deleteExpenseGroup, loading: deleteLoading } =
    useDeleteExpenseGroup();

  const [amount, setAmount] = useState(
    initialData?.amount ? formatAmountForEdit(initialData.amount) : "",
  );
  const [categoryId, setCategoryId] = useState(
    initialData?.category?.id ?? expenseCategories[0]?.id ?? "",
  );
  const [description, setDescription] = useState(
    initialData?.description ?? "",
  );
  const [date, setDate] = useState(
    initialData?.date ? parseDateOnly(initialData.date) : new Date(),
  );
  const [selectedMembers, setSelectedMembers] = useState<string[]>(
    initialData?.groupUsers?.map((u) => u.id) ?? [],
  );
  const [paidBy, setPaidBy] = useState(
    initialData?.owner?.id ?? loggedUser?.id ?? "",
  );

  const isFormValid = useMemo(() => {
    const numericAmount = parseDecimalAmount(amount);
    return (
      numericAmount > 0 &&
      Boolean(categoryId) &&
      Boolean(date) &&
      Boolean(paidBy) &&
      selectedMembers.length > 0
    );
  }, [amount, categoryId, date, paidBy, selectedMembers.length]);

  useEffect(() => {
    reloadExpenseCategories({
      walletId: undefined,
      income: false,
    });
  }, []);

  const toggleMember = useCallback((memberId: string) => {
    setSelectedMembers((prev) => {
      const isSelected = prev.includes(memberId);
      if (isSelected && prev.length === 1) return prev;
      return isSelected
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId];
    });
  }, []);

  const buildPayload = useCallback(() => {
    const numericAmount = parseDecimalAmount(amount);
    const basePayload: CreateExpenseGroupRequestDto = {
      amount: numericAmount,
      categoryId,
      description: description || "",
      date: toDateOnly(date),
      ownerId: paidBy,
      splitByUsersIds: selectedMembers,
      currencyId: selectedGroup?.currency?.id || loggedUser?.currency?.id || "",
    };

    if (mode === "edit" && initialData) {
      return {
        ...basePayload,
        id: initialData.id,
      } as UpdateExpenseGroupRequestDto;
    }

    return basePayload;
  }, [
    amount,
    categoryId,
    description,
    date,
    paidBy,
    selectedMembers,
    mode,
    initialData,
    selectedGroup?.currency?.id,
    loggedUser?.currency?.id,
  ]);

  const handleSave = useCallback(async () => {
    if (!selectedGroup || !isFormValid) return;
    try {
      const payload = buildPayload();
      if (mode === "edit" && initialData) {
        await updateExpenseGroup(
          initialData.id,
          payload as UpdateExpenseGroupRequestDto,
        );
      } else {
        await createExpenseGroup(
          selectedGroup.id,
          payload as CreateExpenseGroupRequestDto,
        );
      }
      onSave();
    } catch (err) {
      console.error(err);
    }
  }, [
    selectedGroup,
    isFormValid,
    buildPayload,
    mode,
    initialData,
    createExpenseGroup,
    updateExpenseGroup,
    onSave,
  ]);

  const handleDelete = useCallback(() => {
    if (!initialData || !selectedGroup) return;
    confirmDelete({
      title: t("forms.expense.delete.alert.title"),
      message: t("forms.expense.delete.alert.message"),
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      onConfirm: async () => {
        try {
          await deleteExpenseGroup(initialData.id);
          onSave();
        } catch (err) {
          console.error(err);
        }
      },
    });
  }, [initialData, selectedGroup, deleteExpenseGroup, onSave, t]);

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
            text={t("forms.expense.saveButton")}
            fullWidth
            disabled={!isFormValid || createLoading || updateLoading}
            onPress={handleSave}
          />
          {mode === "edit" && initialData && (
            <Button
              variant="outline"
              icon={<Trash2 size={18} color={colors.primary} />}
              text={t("common.delete")}
              fullWidth
              disabled={deleteLoading}
              onPress={handleDelete}
            />
          )}
        </FormFooter>
      }
    >
      {selectedGroup && (
        <View style={styles.fieldGroup}>
          <InputField
            icon={<Text>{selectedGroup.icon}</Text>}
            value={selectedGroup.name}
            placeholder={selectedGroup.name}
            editable={false}
            onChangeText={() => {}}
          />
        </View>
      )}

      <View style={styles.fieldGroup}>
        <CategorySelector
          categories={expenseCategories}
          selectedCategory={categoryId}
          onSelectCategory={setCategoryId}
        />
      </View>

      <View style={styles.fieldGroup}>
        <InputField
          icon={<FileText size={20} color={colors.primaryMuted} />}
          placeholder={t("forms.expense.description")}
          value={description}
          onChangeText={setDescription}
        />
      </View>

      <View style={styles.fieldGroup}>
        <DatePicker value={date} onChange={setDate} />
      </View>

      <View style={styles.fieldGroup}>
        <AmountInput
          value={amount}
          onChangeText={(text) => setAmount(text.replace(/\./g, ","))}
          currency={selectedGroup?.currency?.symbol}
        />
      </View>

      <PaidBySelector
        members={groupUsers}
        selectedId={paidBy}
        onSelect={setPaidBy}
      />

      <MemberSelector
        members={groupUsers}
        selectedIds={selectedMembers}
        onToggle={toggleMember}
        totalAmount={amount}
        currency={selectedGroup?.currency?.symbol || "€"}
      />
    </FormKeyboardScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 16,
    backgroundColor: "transparent",
  },
  contentContainer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  fieldGroup: {
    marginBottom: 16,
  },
});
