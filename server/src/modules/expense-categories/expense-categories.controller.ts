import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ExpenseCategoriesService } from './expense-categories.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/users.entity';
import {
  createExpenseCategorySchema,
  syncExpenseCategoriesSchema,
} from '@fleexo/shared';
// Types in decorated signatures must be type-only imports.
import type {
  CreateExpenseCategoryInput,
  SyncExpenseCategoriesInput,
} from '@fleexo/shared';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';

@Controller('expense-categories')
@UseGuards(JwtAuthGuard)
export class ExpenseCategoriesController {
  constructor(
    private readonly expenseCategoriesService: ExpenseCategoriesService,
  ) {}

  @Get()
  async getAll(@CurrentUser() user: User, @Query('income') income: string) {
    return this.expenseCategoriesService.getAllCategories(user, income);
  }

  @Put('sync')
  async sync(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(syncExpenseCategoriesSchema))
    dto: SyncExpenseCategoriesInput,
  ) {
    return this.expenseCategoriesService.syncCategories(user, dto.categories);
  }

  @Get('available-for-budget')
  async getAvailableForBudget(
    @CurrentUser() user: User,
    @Query('walletId') walletId?: string,
  ) {
    return this.expenseCategoriesService.getCategoriesAvailableForBudget(
      user.id,
      walletId,
    );
  }

  @Get('with-budgets')
  async getWithBudgets(@CurrentUser() user: User) {
    return this.expenseCategoriesService.getCategoryIdsWithBudgets(user.id);
  }

  @Get(':walletId')
  async getByWallet(
    @CurrentUser() user: User,
    @Param('walletId') walletId: string,
    @Query('income') income?: string,
  ) {
    return this.expenseCategoriesService.getCategoriesByWallet(
      user.id,
      walletId,
      income,
    );
  }

  @Post()
  async create(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(createExpenseCategorySchema))
    dto: CreateExpenseCategoryInput,
  ) {
    return this.expenseCategoriesService.createCategory(user.id, dto);
  }
}
