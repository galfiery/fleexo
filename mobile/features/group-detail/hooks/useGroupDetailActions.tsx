import { t } from "i18next";
import { useCallback } from "react";

import { useAppModal } from "@/components/modals/context/AppModalContext";
import SplitInfoModalContent from "@/components/modals/SplitInfoModal";
import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { ExpenseGroupDetail } from "@/features/expenses/dto/expenses.dto";
import ExpenseGroupForm from "@/features/expenses/forms/ExpenseGroupForm";
import { GroupBase } from "@/features/groups/dto/group.dto";
import GroupForm from "@/features/groups/forms/GroupForm";
import { confirmDelete } from "@/utils/confirmDelete";
import { useDeleteExpenseGroup } from "./useDeleteExpenseGroup";
import { useLeaveGroup } from "./useLeaveGroup";

type UseGroupDetailActionsProps = {
  selectedGroup: GroupBase | undefined;
  reload: () => void;
  reloadOverview: () => void;
  selectExpense: (expense: ExpenseGroupDetail) => void;
};

export function useGroupDetailActions({
  selectedGroup,
  reload,
  reloadOverview,
  selectExpense,
}: UseGroupDetailActionsProps) {
  const { open } = useAppModal();
  const { deleteExpenseGroup } = useDeleteExpenseGroup();
  const { leaveGroup, loading: leaveGroupLoading } = useLeaveGroup();
  const user = useAuthStore((state) => state.user);

  const handleEditGroup = useCallback(() => {
    if (!selectedGroup) return;

    const isOwner = selectedGroup?.ownerId === user?.id;
    const isReadOnly = !isOwner;
    open(
      (close) => (
        <GroupForm
          mode="edit"
          initialData={selectedGroup}
          isReadOnly={isReadOnly}
          onSave={() => {
            close();
            reloadOverview();
          }}
          onCancel={close}
        />
      ),
      { title: isReadOnly ? selectedGroup.name : t("forms.group.editTitle") },
    );
  }, [open, selectedGroup, reloadOverview]);

  const handleExpenseEdit = useCallback(
    (expense: ExpenseGroupDetail) => {
      if (!selectedGroup) return;
      selectExpense(expense);
      open(
        (close) => (
          <ExpenseGroupForm
            mode="edit"
            initialData={expense}
            onSave={() => {
              close();
              reload();
              reloadOverview();
            }}
            onCancel={close}
          />
        ),
        { title: t("forms.expense.editTitle") },
      );
    },
    [selectedGroup, selectExpense, open, reload, reloadOverview, t],
  );

  const handleDeleteExpenseGroup = useCallback(
    async (expenseId: string) => {
      try {
        await deleteExpenseGroup(expenseId);
      } catch (err) {
        console.error(err);
      }
    },
    [deleteExpenseGroup],
  );

  const handleExpensePress = useCallback(
    (expense: ExpenseGroupDetail, group: GroupBase) => {
      open(
        (close) => (
          <SplitInfoModalContent
            splitBetween={expense.groupUsers}
            totalAmount={expense.amount}
            paidBy={expense.owner}
            currency={group?.currency?.symbol ?? "€"}
            onCancel={close}
            onEdit={() => handleExpenseEdit(expense)}
          />
        ),
        {
          title: t("modals.splitInfo.title"),
          fullscreen: false,
        },
      );
    },
    [open, t, handleExpenseEdit],
  );

  const handleLeaveGroup = useCallback(() => {
    if (!selectedGroup || leaveGroupLoading) return;

    const isOwner = selectedGroup.ownerId === user?.id;

    confirmDelete({
      title: t("common.leaveGroupAlert.title"),
      message: isOwner
        ? t("common.leaveGroupAlert.ownerMessage")
        : t("common.leaveGroupAlert.message"),
      confirmLabel: t("common.leave"),
      cancelLabel: t("common.cancel"),
      onConfirm: () => {
        if (leaveGroupLoading) return;
        leaveGroup(selectedGroup.id).catch(console.error);
      },
    });
  }, [selectedGroup, leaveGroupLoading, leaveGroup, user?.id, t]);

  const handleAddExpense = useCallback(() => {
    if (!selectedGroup) return;
    open(
      (close) => (
        <ExpenseGroupForm
          mode="create"
          onSave={() => {
            close();
            reload();
            reloadOverview();
          }}
          onCancel={close}
        />
      ),
      { title: t("forms.expense.title") },
    );
  }, [open, selectedGroup, reload, reloadOverview]);

  return {
    handleEditGroup,
    handleExpensePress,
    handleAddExpense,
    handleDeleteExpenseGroup,
    handleLeaveGroup,
    leaveGroupLoading,
  };
}
