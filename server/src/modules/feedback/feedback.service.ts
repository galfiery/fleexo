import { BadRequestException, Injectable } from '@nestjs/common';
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

  /** `message` comes as feedbackSchema parsed it: trimmed, within limits. */
  async submitFeedback(
    userId: string,
    userEmail: string,
    message: string,
  ): Promise<{ success: true }> {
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
