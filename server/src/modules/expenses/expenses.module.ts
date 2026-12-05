import { forwardRef, Module } from '@nestjs/common';
import { ExpensesController } from './expenses.controller';
import { ExpensesService } from './expenses.service';
import { Expense } from './entities/expense.entity';
import { Group } from '../groups/entities/groups.entity';
import { Currency } from '../currencies/entities/currency.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExpenseHasUserModule } from '../expense-has-users/expense-has-users.module';
import { Wallet } from '../wallets/entities/wallet.entity';
import { Budget } from '../budgets/entities/budget.entity';
import { UsersModule } from '../users/users.module';
import { RecurringTransactionsModule } from '../recurring-transactions/recurring-transactions.module';
import { ExpenseCategoriesModule } from '../expense-categories/expense-categories.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { BudgetsModule } from '../budgets/budgets.module';
import { CurrenciesModule } from '../currencies/currencies.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Expense, Group, Currency, Wallet, Budget]),
    ExpenseHasUserModule,
    UsersModule,
    RecurringTransactionsModule,
    ExpenseCategoriesModule,
    NotificationsModule,
    CurrenciesModule,
    forwardRef(() => BudgetsModule),
  ],
  controllers: [ExpensesController],
  providers: [ExpensesService],
  exports: [ExpensesService],
})
export class ExpensesModule {}
