import { forwardRef, Module } from '@nestjs/common';
import { ExpensesController } from './expenses.controller';
import { ExpensesService } from './expenses.service';
import { Expense } from './entities/expense.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExpenseHasUserModule } from '../expense-has-users/expense-has-users.module';
import { UsersModule } from '../users/users.module';
import { RecurringTransactionsModule } from '../recurring-transactions/recurring-transactions.module';
import { LinkedIdsModule } from '../linked-ids/linked-ids.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { BudgetsModule } from '../budgets/budgets.module';
import { CurrenciesModule } from '../currencies/currencies.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Expense]),
    ExpenseHasUserModule,
    UsersModule,
    RecurringTransactionsModule,
    LinkedIdsModule,
    NotificationsModule,
    CurrenciesModule,
    forwardRef(() => BudgetsModule),
  ],
  controllers: [ExpensesController],
  providers: [ExpensesService],
  exports: [ExpensesService],
})
export class ExpensesModule {}
