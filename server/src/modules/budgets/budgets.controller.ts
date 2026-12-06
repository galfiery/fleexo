import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/users.entity';
import { BudgetsService } from './budgets.service';
import { createBudgetSchema, updateBudgetSchema } from '@fleexo/shared';
// Types in decorated signatures must be type-only imports.
import type { CreateBudgetInput, UpdateBudgetInput } from '@fleexo/shared';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';

@Controller('budgets')
@UseGuards(JwtAuthGuard)
export class BudgetsController {
  constructor(private readonly budgetsService: BudgetsService) {}

  @Get()
  getAll(@CurrentUser() user: User, @Query('walletId') walletId?: string) {
    return this.budgetsService.findAllByUserAndWallet(user.id, walletId);
  }

  @Post()
  create(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(createBudgetSchema)) dto: CreateBudgetInput,
  ) {
    return this.budgetsService.create(user.id, dto);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(updateBudgetSchema)) dto: UpdateBudgetInput,
  ) {
    return this.budgetsService.update(id, user.id, dto);
  }

  // Budgets aren't a Premium feature today (creating one already isn't
  // gated), so pause/resume/delete aren't either — consistent with that
  // existing product model rather than introducing a new restriction.
  @Patch(':id/pause')
  @HttpCode(HttpStatus.NO_CONTENT)
  pause(@Param('id') id: string, @CurrentUser() user: User) {
    return this.budgetsService.pause(id, user.id);
  }

  @Patch(':id/resume')
  @HttpCode(HttpStatus.NO_CONTENT)
  resume(@Param('id') id: string, @CurrentUser() user: User) {
    return this.budgetsService.resume(id, user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string, @CurrentUser() user: User) {
    return this.budgetsService.remove(id, user.id);
  }

  @Get(':budgetId/expenses')
  getByBudget(@Param('budgetId') budgetId: string, @CurrentUser() user: User) {
    return this.budgetsService.findExpensesByBudget(budgetId, user.id);
  }
}
