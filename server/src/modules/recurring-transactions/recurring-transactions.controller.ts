import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/users.entity';
import { PremiumGuard } from '../subscriptions/guards/premium.guard';
import { RecurringTransactionsService } from './recurring-transactions.service';
import {
  createRecurringTransactionSchema,
  updateRecurringTransactionSchema,
} from '@fleexo/shared';
// Types in decorated signatures must be type-only imports.
import type {
  CreateRecurringTransactionInput,
  UpdateRecurringTransactionInput,
} from '@fleexo/shared';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';

@Controller('recurring-transactions')
@UseGuards(JwtAuthGuard)
export class RecurringTransactionsController {
  constructor(
    private readonly recurringTransactionsService: RecurringTransactionsService,
  ) {}

  @Get()
  getAll(@CurrentUser() user: User) {
    return this.recurringTransactionsService.findAllByOwner(user.id);
  }

  @Get(':id')
  getOne(@CurrentUser() user: User, @Param('id') id: string) {
    return this.recurringTransactionsService.findOne(id, user.id);
  }

  // Recurring expenses/income are a Premium feature. Starting a new series
  // and modifying an existing one's settings (frequency, amount, category,
  // ...) both require Premium — viewing and stopping an existing one stay
  // available to everyone (so a lapsed subscriber can still see and turn
  // off what they already made, just not keep tweaking it). The automatic
  // "stops renewing once Premium expires" side of this is enforced
  // per-generation in RecurringTransactionsService (see
  // generateOccurrences), not here — this guard only covers direct edits.
  @Post()
  @UseGuards(PremiumGuard)
  create(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(createRecurringTransactionSchema))
    dto: CreateRecurringTransactionInput,
  ) {
    return this.recurringTransactionsService.create(user.id, dto);
  }

  @Patch(':id')
  @UseGuards(PremiumGuard)
  update(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateRecurringTransactionSchema))
    dto: UpdateRecurringTransactionInput,
  ) {
    return this.recurringTransactionsService.update(id, user.id, dto);
  }

  // Pause — soft: the template and every expense it already generated are
  // kept, only future generation stops. Guard-free like the old DELETE-as-
  // stop route used to be: a lapsed Premium subscriber must still be able
  // to turn off something they already made.
  @Patch(':id/pause')
  @HttpCode(HttpStatus.NO_CONTENT)
  pause(@CurrentUser() user: User, @Param('id') id: string) {
    return this.recurringTransactionsService.stop(id, user.id);
  }

  // Resume — re-enables future generation. Premium-gated like update():
  // this is "keep tweaking/using" the feature, not "turn off what I
  // already made", and a resumed series only actually renews for as long
  // as isStillAuthorizedByPremium keeps agreeing (see the service).
  @Patch(':id/resume')
  @UseGuards(PremiumGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  resume(@CurrentUser() user: User, @Param('id') id: string) {
    return this.recurringTransactionsService.resume(id, user.id);
  }

  // Permanent delete — distinct from pause above. Available to everyone for
  // the same reason pause is: removing something you already made must
  // never require an active subscription.
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: User, @Param('id') id: string) {
    return this.recurringTransactionsService.remove(id, user.id);
  }
}
