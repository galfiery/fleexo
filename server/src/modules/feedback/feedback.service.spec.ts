import { BadRequestException } from '@nestjs/common';
import { MailService } from '../mail/mail.service';
import { createService } from '../../testing/create-service';
import { MAX_FEEDBACK_LENGTH } from '@fleexo/shared';
import { FeedbackService } from './feedback.service';

describe('FeedbackService', () => {
  function buildService() {
    const mailService: any = {
      sendFeedbackEmail: jest.fn().mockResolvedValue(true),
    };
    const service = createService(FeedbackService, [
      [MailService, mailService],
    ]);
    return { service, mailService };
  }

  it('rejects an empty submission', async () => {
    const { service } = buildService();
    await expect(
      service.submitFeedback('user-1', 'a@b.com', '   '),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects a submission longer than the max length', async () => {
    const { service } = buildService();
    const tooLong = 'x'.repeat(MAX_FEEDBACK_LENGTH + 1);
    await expect(
      service.submitFeedback('user-1', 'a@b.com', tooLong),
    ).rejects.toThrow(BadRequestException);
  });

  it('trims whitespace before sending', async () => {
    const { service, mailService } = buildService();
    await service.submitFeedback(
      'user-1',
      'a@b.com',
      '  add multiple wallets please  ',
    );
    expect(mailService.sendFeedbackEmail).toHaveBeenCalledWith(
      'user-1',
      'a@b.com',
      'add multiple wallets please',
    );
  });

  it('returns { success: true } on success', async () => {
    const { service } = buildService();
    await expect(
      service.submitFeedback('user-1', 'a@b.com', 'great app'),
    ).resolves.toEqual({ success: true });
  });

  it("propagates a mail send failure rather than swallowing it (matches sendVerificationEmail's call site — NestJS's default exception handling sanitizes it before it reaches the client)", async () => {
    const mailService: any = {
      sendFeedbackEmail: jest
        .fn()
        .mockRejectedValue(new Error('SMTP auth failed: bad credentials')),
    };
    const service = createService(FeedbackService, [
      [MailService, mailService],
    ]);

    await expect(
      service.submitFeedback('user-1', 'a@b.com', 'idea'),
    ).rejects.toThrow('SMTP auth failed: bad credentials');
  });

  it('blocks a second submission from the same user within the cooldown window', async () => {
    const { service } = buildService();
    await service.submitFeedback('user-1', 'a@b.com', 'first idea');
    await expect(
      service.submitFeedback('user-1', 'a@b.com', 'second idea'),
    ).rejects.toThrow(BadRequestException);
  });

  it('does not apply one user’s cooldown to another user', async () => {
    const { service } = buildService();
    await service.submitFeedback('user-1', 'a@b.com', 'first idea');
    await expect(
      service.submitFeedback('user-2', 'c@d.com', 'different idea'),
    ).resolves.toEqual({ success: true });
  });
});
