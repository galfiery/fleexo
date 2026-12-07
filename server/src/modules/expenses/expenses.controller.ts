import {
  Controller,
  Get,
  UseGuards,
  Post,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ExpensesService } from './expenses.service';
import { User } from '../users/entities/users.entity';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { createExpenseSchema, updateExpenseSchema } from '@fleexo/shared';
import type { CreateExpenseInput, UpdateExpenseInput } from '@fleexo/shared';
import { ZodBody } from '../../common/zod-body.decorator';
import { ExpenseBase } from './dto/expense.dto';

@Controller('expenses')
@UseGuards(JwtAuthGuard)
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Get()
  getAll(@CurrentUser() user: User): Promise<ExpenseBase[]> {
    return this.expensesService.getExpenses(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: User,
    @ZodBody(createExpenseSchema) dto: CreateExpenseInput,
  ) {
    return this.expensesService.createExpense(dto, user.id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @ZodBody(updateExpenseSchema) dto: UpdateExpenseInput,
  ) {
    return this.expensesService.updateExpense(id, dto, user.id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  delete(@CurrentUser() user: User, @Param('id') id: string) {
    return this.expensesService.deleteExpense(id, user.id);
  }
}
