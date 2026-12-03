import { BadRequestException, Injectable } from '@nestjs/common';
import { MailService } from '../mail/mail.service';

export const FEEDBACK_MAX_LENGTH = 2000;
const COOLDOWN_MS = 30_000;

@Injectable()
export class FeedbackService {
    // Minimal in-memory per-user cooldown. The backend has no rate-limiting
    // infrastructure (no @nestjs/throttler, no Redis) — this is intentionally
    // just a Map on this singleton service rather than a new subsystem, and
    // is scoped to this one endpoint only.
    private readonly lastSubmissionAt = new Map<string, number>();

    constructor(private readonly mailService: MailService) {}

    async submitFeedback(userId: string, userEmail: string, rawMessage: string): Promise<{ success: true }> {
        // Server-side validation — never trust the frontend's checks alone.
        const message = (rawMessage ?? '').trim();

        if (!message) {
            throw new BadRequestException('Feedback message is required.');
        }

        if (message.length > FEEDBACK_MAX_LENGTH) {
            throw new BadRequestException(`Feedback message must be at most ${FEEDBACK_MAX_LENGTH} characters.`);
        }

        const lastSubmission = this.lastSubmissionAt.get(userId);
        if (lastSubmission && Date.now() - lastSubmission < COOLDOWN_MS) {
            throw new BadRequestException('Please wait a moment before sending another request.');
        }
        this.lastSubmissionAt.set(userId, Date.now());
        
        await this.mailService.sendFeedbackEmail(userId, userEmail, message);

        return { success: true };
    }
}
