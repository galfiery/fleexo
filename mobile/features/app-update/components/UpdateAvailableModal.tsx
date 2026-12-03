import { PromptModal } from "@/components/modals/PromptModal";
import { Download, Sparkles } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";

type Props = {
  storeVersion: string;
  onUpdate: () => void;
  onDismiss: () => void;
};

export function UpdateAvailableModal({
  storeVersion,
  onUpdate,
  onDismiss,
}: Props) {
  const { t } = useTranslation();

  return (
    <PromptModal
      icon={Sparkles}
      title={t("modals.appUpdate.title")}
      message={t("modals.appUpdate.message", { version: storeVersion })}
      confirmIcon={Download}
      confirmLabel={t("modals.appUpdate.updateNow")}
      dismissLabel={t("modals.appUpdate.later")}
      onConfirm={onUpdate}
      onDismiss={onDismiss}
    />
  );
}
