import { useAppModal } from "@/components/modals/context/AppModalContext";
import React, { useEffect } from "react";
import { useAppUpdateCheck } from "../hooks/useAppUpdateCheck";
import { UpdateAvailableModal } from "./UpdateAvailableModal";

/**
 * Renderless: runs the startup update check and, when a newer store version
 * is found, surfaces it through the app's shared modal (AppModalContext) so
 * it looks and behaves like every other in-app prompt.
 */
export function AppUpdateChecker() {
  const { open, close } = useAppModal();
  const { storeVersion, dismiss, openStore } = useAppUpdateCheck();

  useEffect(() => {
    if (!storeVersion) return;

    open(
      <UpdateAvailableModal
        storeVersion={storeVersion}
        onUpdate={() => {
          openStore();
          close();
        }}
        onDismiss={() => {
          dismiss();
          close();
        }}
      />,
      { hideHeader: true, dismissible: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeVersion]);

  return null;
}
