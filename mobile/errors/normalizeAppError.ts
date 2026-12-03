import { AxiosError } from "axios";
import { t } from "i18next";
import { AppError } from "./AppError";

export function normalizeApiError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  if (error && (error as AxiosError).isAxiosError) {
    const axiosError = error as AxiosError<any>;
    const status = axiosError.response?.status;

    if (!axiosError.response) {
      return new AppError(t("errors.http.serverError"), "NETWORK_ERROR");
    }

    switch (status) {
      case 400:
        return new AppError(
          t("errors.http.validationError"),
          "VALIDATION_ERROR",
          status,
          axiosError.response.data,
        );
      case 401:
        return new AppError(
          t("errors.http.unauthorized"),
          "UNAUTHORIZED",
          status,
        );
      case 403:
        return new AppError(t("errors.http.forbidden"), "FORBIDDEN", status);
      case 404:
        return new AppError(t("errors.http.notFound"), "NOT_FOUND", status);
      case 429:
        return new AppError(
          t("errors.http.tooManyRequests"),
          "TOO_MANY_REQUESTS",
          status,
        );
      case 500:
        return new AppError(
          t("errors.http.serverError"),
          "SERVER_ERROR",
          status,
        );
    }
  }

  return new AppError("Errore imprevisto", "UNKNOWN_ERROR");
}
