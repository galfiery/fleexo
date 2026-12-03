import { PromptModal } from "@/components/modals/PromptModal";
import { Star } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";

type Props = {
  onRate: () => void;
  onNotNow: () => void;
};

/**
 * Fleexo's own small pre-prompt, shown before ever touching the native
 * review API — never a fake App Store/Play Store dialog.
 */
export function RatingPromptModal({ onRate, onNotNow }: Props) {
  const { t } = useTranslation();

  return (
    <PromptModal
      icon={Star}
      title={t("modals.rating.title")}
      message={t("modals.rating.message")}
      confirmIcon={Star}
      confirmLabel={t("modals.rating.rate")}
      dismissLabel={t("modals.rating.notNow")}
      onConfirm={onRate}
      onDismiss={onNotNow}
    />
  );
}
