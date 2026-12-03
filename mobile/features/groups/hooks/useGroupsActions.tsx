import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { useAppModal } from "@/components/modals/context/AppModalContext";
import GroupForm from "../forms/GroupForm";

type UseGroupsActionsProps = {
  onGroupCreated: () => void;
};

export function useGroupsActions({ onGroupCreated }: UseGroupsActionsProps) {
  const { t } = useTranslation();
  const { open } = useAppModal();

  const handleAddGroup = useCallback(() => {
    open(
      (close) => (
        <GroupForm
          mode="create"
          onSave={() => {
            close();
            onGroupCreated();
          }}
          onCancel={close}
          isReadOnly={false}
        />
      ),
      { title: t("forms.group.title") },
    );
  }, [open, onGroupCreated, t]);

  return {
    handleAddGroup,
  };
}
