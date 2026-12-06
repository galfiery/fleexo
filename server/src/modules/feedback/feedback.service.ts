import { BadRequestException, Injectable } from '@nestjs/common';
import { MAX_FEEDBACK_LENGTH } from '@fleexo/shared';
import { MailService } from '../mail/mail.service';

const COOLDOWN_MS = 30_000;

@Injectable()
export class FeedbackService {
  // Minimal in-memory per-user cooldown. The backend has no rate-limiting
  // infrastructure (no @nestjs/throttler, no Redis) — this is intentionally
  // just a Map on this singleton service rather than a new subsystem, and
  // is scoped to this one endpoint only.
  private readonly lastSubmissionAt = new Map<string, number>();

  constructor(private readonly mailService: MailService) {}

  async submitFeedback(
    userId: string,
    userEmail: string,
    rawMessage: string,
  ): Promise<{ success: true }> {
    // feedbackSchema already checks the body on the route; checked again
    // here so the service is safe to call on its own.
    const message = (rawMessage ?? '').trim();

    if (!message) {
      throw new BadRequestException('Feedback message is required.');
    }

    if (message.length > MAX_FEEDBACK_LENGTH) {
      throw new BadRequestException(
        `Feedback message must be at most ${MAX_FEEDBACK_LENGTH} characters.`,
      );
    }

    const lastSubmission = this.lastSubmissionAt.get(userId);
    if (lastSubmission && Date.now() - lastSubmission < COOLDOWN_MS) {
      throw new BadRequestException(
        'Please wait a moment before sending another request.',
      );
    }
    this.lastSubmissionAt.set(userId, Date.now());

    await this.mailService.sendFeedbackEmail(userId, userEmail, message);

    return { success: true };
  }
}
