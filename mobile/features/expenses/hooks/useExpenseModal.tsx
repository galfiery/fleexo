import { useAppModal } from "@/components/modals/context/AppModalContext";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { ExpenseBase } from "../dto/expenses.dto";
import TransactionForm from "../forms/TransactionForm";

type OpenParams = {
  isIncome: boolean;
  expense?: ExpenseBase;
  disabled?: boolean;
};

/**
 * Opens the expense/income form in the app modal. Callers have nothing to
 * refresh on save: the form's own mutations invalidate every affected query.
 */
export function useExpenseModal() {
  const { t } = useTranslation();
  const { open } = useAppModal();

  const openForm = useCallback(
    ({ isIncome, expense, disabled }: OpenParams) => {
      const kind = isIncome ? "income" : "expense";

      open(
        (close) => (
          <TransactionForm
            // The modal has a single content slot: without a key, opening
            // another transaction in it could keep the previous one's state.
            key={expense?.id ?? `new-${kind}`}
            isIncome={isIncome}
            mode={expense ? "edit" : "create"}
            initialData={expense}
            disabled={disabled}
            onSave={close}
          />
        ),
        { title: t(`forms.${kind}.${expense ? "editTitle" : "title"}`) },
      );
    },
    [open, t],
  );

  const openCreateExpense = useCallback(
    () => openForm({ isIncome: false }),
    [openForm],
  );

  const openCreateIncome = useCallback(
    () => openForm({ isIncome: true }),
    [openForm],
  );

  const openExpense = useCallback(
    (expense: ExpenseBase) =>
      openForm({ isIncome: !!expense.isIncome, expense }),
    [openForm],
  );

  /** Opens an expense read-only. */
  const openLockedExpense = useCallback(
    (expense: ExpenseBase) =>
      openForm({ isIncome: !!expense.isIncome, expense, disabled: true }),
    [openForm],
  );

  return {
    openCreateExpense,
    openCreateIncome,
    openExpense,
    openLockedExpense,
  };
}
