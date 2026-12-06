import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/users.entity';
import { FeedbackService } from './feedback.service';
import { feedbackSchema } from '@fleexo/shared';
// Types in decorated signatures must be type-only imports.
import type { FeedbackInput } from '@fleexo/shared';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';

@Controller('feedback')
@UseGuards(JwtAuthGuard)
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post()
  async submit(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(feedbackSchema)) dto: FeedbackInput,
  ) {
    // Identity always comes from the authenticated session — never from
    // the request body — so a caller cannot spoof userId/email.
    return this.feedbackService.submitFeedback(
      user.id,
      user.email,
      dto.message,
    );
  }
}
