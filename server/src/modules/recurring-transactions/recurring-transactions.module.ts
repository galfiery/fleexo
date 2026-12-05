import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { RecurringTransaction } from './entities/recurring-transaction.entity';
import { Expense } from '../expenses/entities/expense.entity';
import { Group } from '../groups/entities/groups.entity';
import { RecurringTransactionsService } from './recurring-transactions.service';
import { RecurringTransactionsController } from './recurring-transactions.controller';
import { GroupHasUsersModule } from '../group-has-users/group-has-users.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { CurrenciesModule } from '../currencies/currencies.module';
import { ExpenseCategoriesModule } from '../expense-categories/expense-categories.module';
import { Wallet } from '../wallets/entities/wallet.entity';
import { Budget } from '../budgets/entities/budget.entity';

@Module({
  imports: [
    // Expense/Group/Wallet/Budget are registered here (not imported via
    // their modules) so this module has no dependency on ExpensesModule —
    // ExpensesModule depends on this module (to trigger lazy catch-up on
    // read), and WalletsModule/BudgetsModule depend on ExpensesModule, so
    // importing any of them here would create a circular dependency.
    TypeOrmModule.forFeature([
      RecurringTransaction,
      Expense,
      Group,
      Wallet,
      Budget,
    ]),
    GroupHasUsersModule,
    SubscriptionsModule,
    NotificationsModule,
    CurrenciesModule,
    ExpenseCategoriesModule,
  ],
  controllers: [RecurringTransactionsController],
  providers: [RecurringTransactionsService],
  exports: [RecurringTransactionsService],
})
export class RecurringTransactionsModule {}
