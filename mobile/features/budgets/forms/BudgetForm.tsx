import { Calendar, Check, Trash2 } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";

import AmountInput from "@/components/ui/AmountInput";
import Button from "@/components/ui/Button";
import DatePicker from "@/components/ui/DatePicker";
import { Filter, FilterChips } from "@/components/ui/FilterChips";
import { FormFooter } from "@/components/ui/FormFooter";
import FormKeyboardScreen from "@/components/ui/FormKeyboardScreen";
import InputField from "@/components/ui/InputField";
import SegmentedTabs from "@/components/ui/SegmentedTabs";
import CategorySelector from "@/features/expenses/components/CategorySelector";

import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BudgetBase } from "@/features/budgets/dto/budget.dto";
import { useExpenseCategories } from "@/features/expenses/hooks/useExpenseCategories";
import { useCreateBudget } from "@/features/budgets/hooks/useCreateBudget";
import { useDeleteBudget } from "@/features/budgets/hooks/useDeleteBudget";
import { useUpdateBudget } from "@/features/budgets/hooks/useUpdateBudget";
import { getCategoryLabel } from "@/features/expenses/utils/category-label";
import { useTheme } from "@/features/theme/useTheme";
import { useWallet } from "@/features/wallets/hooks/useWallet";
import { confirmDelete } from "@/utils/confirmDelete";
import { parseDecimalAmount, formatAmountForEdit } from "@/utils/amount";

type BudgetFrequency = "weekly" | "monthly";
type BudgetType = "standard" | "long";

const parseLocalDate = (raw: string | Date | null | undefined): Date => {
  if (!raw) return new Date();
  if (raw instanceof Date) return raw;
  if (typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return new Date(raw + "T00:00:00");
  }
  return new Date(raw);
};

const dayOfMonthToDate = (day: number): Date => {
  const d = new Date();
  d.setDate(day);
  d.setHours(0, 0, 0, 0);
  return d;
};

interface BudgetFormProps {
  initialData?: BudgetBase;
  mode?: "create" | "edit";
  onSave: () => void;
}

export default function BudgetForm({
  initialData,
  mode = "create",
  onSave,
}: BudgetFormProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const user = useAuthStore((state) => state.user);
  const insets = useSafeAreaInsets();

  const {
    expenseCategories: budgetCategories,
    reload: reloadBudgetCategories,
  } = useExpenseCategories();
  const { selectedWallet } = useWallet();

  const { createBudget, loading: createLoading } = useCreateBudget();
  const { updateBudget, loading: updateLoading } = useUpdateBudget();
  const { deleteBudget, loading: deleteLoading } = useDeleteBudget();

  const [activeTab, setActiveTab] = useState<BudgetType>("standard");
  const [amount, setAmount] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  // Standard
  const [frequency, setFrequency] = useState<BudgetFrequency>("monthly");
  const [dayOfMonth, setDayOfMonth] = useState("1");

  // Long
  const [startDate, setStartDate] = useState<Date>(() => dayOfMonthToDate(1));
  const [endDate, setEndDate] = useState<Date>(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return d;
  });

  useEffect(() => {
    const init = async () => {
      await reloadBudgetCategories({
        walletId: selectedWallet?.id,
        income: false,
      });

      if (mode === "edit" && initialData) {
        setAmount(formatAmountForEdit(initialData.amount));
        setSelectedCategory(initialData.category.id || "");

        if (initialData.type === "long") {
          setActiveTab("long");
          setStartDate(parseLocalDate(initialData.startDate));
          setEndDate(parseLocalDate(initialData.endDate));
        } else {
          setActiveTab("standard");
          const freq = initialData.frequency as BudgetFrequency;
          setFrequency(freq);

          if (freq === "monthly" && initialData.dayOfMonth != null) {
            setDayOfMonth(String(initialData.dayOfMonth));
          }

          setStartDate(parseLocalDate(initialData.startDate));
        }
      }
    };

    init();
  }, []);

  useEffect(() => {
    if (activeTab !== "standard" || frequency !== "monthly") return;

    const parsed = parseInt(dayOfMonth, 10);
    if (isNaN(parsed) || parsed < 1 || parsed > 28) return;

    setStartDate(dayOfMonthToDate(parsed));
  }, [dayOfMonth, frequency, activeTab]);

  const handleFrequencyChange = (freq: BudgetFrequency) => {
    setFrequency(freq);
    setDayOfMonth("1");
  };

  const handleDayOfMonthChange = (v: string) => {
    const digits = v.replace(/[^0-9]/g, "");
    if (digits === "") {
      setDayOfMonth("");
      return;
    }
    const n = parseInt(digits, 10);
    setDayOfMonth(n > 28 ? "28" : digits.slice(0, 2));
  };

  const handleStartDateChange = (date: Date) => {
    setStartDate(date);
    if (date >= endDate) {
      const next = new Date(date);
      next.setDate(next.getDate() + 1);
      setEndDate(next);
    }
  };

  const parsedDayOfMonth = parseInt(dayOfMonth, 10);
  const dayOfMonthValid =
    !isNaN(parsedDayOfMonth) && parsedDayOfMonth >= 1 && parsedDayOfMonth <= 28;

  const isFormValid = () => {
    const normalizedAmount = parseDecimalAmount(amount);
    const baseValid = selectedCategory !== "" && normalizedAmount > 0;

    if (activeTab === "long") return baseValid && startDate < endDate;
    if (frequency === "monthly") return baseValid && dayOfMonthValid;

    return baseValid;
  };

  const buildCategoryLabel = (): string => {
    const selectedCat = budgetCategories.find((c) => c.id === selectedCategory);
    return getCategoryLabel(selectedCat, t);
  };

  const handleSave = async () => {
    try {
      const normalizedAmount = parseDecimalAmount(amount);
      const walletId = selectedWallet?.id ?? initialData?.walletId ?? "";

      const categoryLabel = buildCategoryLabel();
      const title = categoryLabel || initialData?.title || "";

      if (activeTab === "long") {
        const data = {
          title,
          amount: normalizedAmount,
          categoryId: selectedCategory,
          walletId,
          type: "long" as BudgetType,
          frequency: "monthly" as BudgetFrequency,
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
        };

        if (mode === "edit" && initialData) {
          await updateBudget({ id: initialData.id, dto: data });
        } else {
          await createBudget(data);
        }
      } else {
        const data = {
          title,
          amount: normalizedAmount,
          categoryId: selectedCategory,
          walletId,
          type: "standard" as BudgetType,
          frequency,
          startDate: startDate.toISOString(),
          endDate: new Date().toISOString(),
          dayOfWeek: undefined,
          dayOfMonth: frequency === "monthly" ? parsedDayOfMonth : undefined,
        };

        if (mode === "edit" && initialData) {
          await updateBudget({ id: initialData.id, dto: data });
        } else {
          await createBudget(data);
        }
      }

      onSave();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = () => {
    if (!initialData) return;

    confirmDelete({
      title: t("common.deleteAlert.title"),
      message: t("common.deleteAlert.message"),
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      onConfirm: () => {
        onSave();
        deleteBudget(initialData.id).catch(console.error);
      },
    });
  };

  const frequencyFilters: Filter<BudgetFrequency>[] = [
    { id: "weekly", label: t("forms.budget.weekly"), value: "weekly" },
    { id: "monthly", label: t("forms.budget.monthly"), value: "monthly" },
  ];

  const endDateMin = new Date(startDate);
  endDateMin.setDate(endDateMin.getDate() + 1);

  const isStandard = activeTab === "standard";
  const isLong = activeTab === "long";
  const isMutating = createLoading || updateLoading;

  return (
    <FormKeyboardScreen
      wrapperStyle={{ paddingBottom: insets.bottom + 30 }}
      scrollStyle={styles.container}
      contentContainerStyle={styles.contentContainer}
      header={
        <SegmentedTabs
          style={styles.tabs}
          tabs={[
            { value: "standard", label: t("forms.budget.typeStandard") },
            { value: "long", label: t("forms.budget.typeLong") },
          ]}
          value={activeTab}
          onChange={setActiveTab}
        />
      }
      footer={
        <FormFooter paddingTop={16}>
          <Button
            variant="primary"
            icon={<Check size={20} color="#ffffff" />}
            text={t("forms.budget.saveButton")}
            fullWidth
            disabled={!isFormValid() || isMutating}
            onPress={handleSave}
          />

          {mode === "edit" && (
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
      <View style={styles.fieldGroup}>
        <CategorySelector
          disabled={mode === "edit"}
          categories={budgetCategories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />
      </View>

      {isStandard && (
        <>
          <View style={styles.fieldGroup}>
            <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
              {t("forms.budget.frequency")}
            </Text>
            <FilterChips
              filters={frequencyFilters}
              activeFilter={frequency}
              onFilterChange={handleFrequencyChange}
            />
          </View>

          {frequency === "monthly" && (
            <View style={styles.fieldGroup}>
              <Text
                style={[styles.sectionLabel, { color: colors.textPrimary }]}
              >
                {t("forms.budget.dayOfMonth")}
              </Text>
              <InputField
                icon={<Calendar size={20} color={colors.primaryMuted} />}
                placeholder={t("forms.budget.dayOfMonth")}
                value={dayOfMonth}
                onChangeText={handleDayOfMonthChange}
                keyboardType="number-pad"
                maxLength={2}
              />
            </View>
          )}
        </>
      )}

      {isLong && (
        <>
          <View style={styles.fieldGroup}>
            <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
              {t("forms.budget.startDate")}
            </Text>
            <DatePicker
              value={startDate}
              onChange={handleStartDateChange}
              showTodayButton
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
              {t("forms.budget.endDate")}
            </Text>
            <DatePicker
              value={endDate}
              onChange={setEndDate}
              showTodayButton
              minimumDate={endDateMin}
            />
          </View>
        </>
      )}

      <View style={styles.fieldGroup}>
        <AmountInput
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          currency={user?.currency?.symbol}
        />
      </View>
    </FormKeyboardScreen>
  );
}

const styles = StyleSheet.create({
  tabs: {
    marginHorizontal: 24,
    marginTop: 16,
    marginBottom: 20,
  },

  container: { flex: 1 },

  contentContainer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },

  fieldGroup: {
    marginBottom: 16,
  },

  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 8,
    marginLeft: 2,
  },
});
