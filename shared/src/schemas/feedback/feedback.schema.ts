import { z } from 'zod';
import { MAX_FEEDBACK_LENGTH } from '../../constants/limits';

/** POST /feedback. Who sent it comes from the session, never the body. */
export const feedbackSchema = z.object({
  message: z.string().trim().min(1).max(MAX_FEEDBACK_LENGTH),
});

export type FeedbackInput = z.infer<typeof feedbackSchema>;
export type FeedbackRequest = z.input<typeof feedbackSchema>;
