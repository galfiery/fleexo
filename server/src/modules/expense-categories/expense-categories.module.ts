import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExpenseCategory } from './entities/expense-category.entity';
import { ExpenseCategoriesController } from './expense-categories.controller';
import { ExpenseCategoriesService } from './expense-categories.service';
import { Expense } from '../expenses/entities/expense.entity';
import { Budget } from '../budgets/entities/budget.entity';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { OwnershipModule } from '../ownership/ownership.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ExpenseCategory, Expense, Budget]),
    SubscriptionsModule,
    OwnershipModule,
  ],
  controllers: [ExpenseCategoriesController],
  providers: [ExpenseCategoriesService],
  exports: [ExpenseCategoriesService],
})
export class ExpenseCategoriesModule {}
