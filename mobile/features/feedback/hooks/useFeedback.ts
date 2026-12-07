import { useMutation } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

import { handleAppError } from "@/errors/hooks/useAppError";
import { formErrors } from "@/utils/formErrors";
import {
  checkForm,
  feedbackSchema,
  MAX_FEEDBACK_LENGTH as FEEDBACK_MAX_LENGTH,
} from "@fleexo/shared";
import FeedbackService from "../services/feedback.service";
// How long the "Thanks!" confirmation stays visible before onSuccess fires
// (closing the modal, if the caller asked for that) — long enough to
// actually be seen, short enough not to feel stuck.
const AUTO_CLOSE_DELAY_MS = 1200;

interface UseFeedbackOptions {
  /** Called once, ~1.2s after a successful submission — not tied to any
   * state that a later re-render could reset, unlike watching `submitted`
   * via an effect. */
  onSuccess?: () => void;
}

export function useFeedback(options: UseFeedbackOptions = {}) {
  const { t } = useTranslation();
  const [message, setMessageState] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (text: string) => FeedbackService.submitFeedback(text),
    onSuccess: () => {
      setSubmitted(true);
      setMessageState("");
      if (options.onSuccess) {
        setTimeout(options.onSuccess, AUTO_CLOSE_DELAY_MS);
      }
    },
    onError: (error) => {
      handleAppError(error);
    },
  });

  const setMessage = useCallback((text: string) => {
    setMessageState((prev) => {
      // Guard against a no-op onChangeText echo (some RN/Android TextInput
      // setups re-fire onChangeText right after a controlled value is
      // cleared programmatically) — without this, that echo would reset
      // `submitted` back to false immediately after a successful send,
      // which used to silently cancel the scheduled auto-close.
      if (text === prev) return prev;
      setValidationError(null);
      setSubmitted(false);
      return text;
    });
  }, []);

  const handleSubmit = useCallback(() => {
    if (mutation.isPending) return; // prevent double submission

    const { data, issues } = checkForm(feedbackSchema, { message });
    if (!data) {
      const errors = formErrors(issues, t, {
        message: {
          required: "forms.feedback.validation.required",
          tooLong: "forms.feedback.validation.tooLong",
        },
      });
      setValidationError(errors.message ?? null);
      return;
    }

    setValidationError(null);
    mutation.mutate(data.message);
  }, [message, mutation, t]);

  return {
    message,
    setMessage,
    handleSubmit,
    isSubmitting: mutation.isPending,
    submitted,
    validationError,
    // Counted as the server will: feedbackSchema trims before its limit.
    charactersRemaining: FEEDBACK_MAX_LENGTH - message.trim().length,
    maxLength: FEEDBACK_MAX_LENGTH,
  };
}
