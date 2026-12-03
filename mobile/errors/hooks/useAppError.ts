import { AppError } from "@/errors/AppError";
import { t } from "i18next";
import Toast from "react-native-toast-message";

export function handleAppError(error: unknown) {
  if (error instanceof AppError) {
    Toast.show({
      type: "error",
      text1: t("common.error"),
      text2: error.message,
    });
    return;
  }

  Toast.show({
    type: "error",
    text1: t("common.error"),
    text2: t("common.genericError"),
  });
}
