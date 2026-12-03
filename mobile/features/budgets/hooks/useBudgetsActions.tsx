import { useAppModal } from "@/components/modals/context/AppModalContext";
import { useCallback } from "react";
import { BudgetBase } from "../dto/budget.dto";
import BudgetForm from "../forms/BudgetForm";

export const useBudgetsActions = (
  screen?:
    ReturnType<typeof import("./useBudgetsScreen").useBudgetsScreen> | any,
) => {
  const { open, close } = useAppModal();

  const openCreateBudgetModal = useCallback(() => {
    const title = screen?.t?.("forms.budget.createTitle") ?? "Create Budget";

    open?.(
      (closeModal: () => void) => (
        <BudgetForm mode="create" onSave={closeModal} />
      ),
      { title },
    );
  }, [open, screen]);

  const openEditBudgetModal = useCallback(
    (budget: BudgetBase) => {
      const title = screen?.t?.("forms.budget.editTitle") ?? "Edit Budget";

      open?.(
        (closeModal: () => void) => (
          <BudgetForm mode="edit" initialData={budget} onSave={closeModal} />
        ),
        { title },
      );
    },
    [open, screen],
  );

  return {
    openCreateBudgetModal,
    openEditBudgetModal,
    closeModal: close,
  };
};
