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
import { LinkedIdsModule } from '../linked-ids/linked-ids.module';

@Module({
  imports: [
    // Expense/Group are registered here (not imported via ExpensesModule/
    // GroupsModule) so this module has no dependency on ExpensesModule —
    // ExpensesModule depends on this module (to trigger lazy catch-up on
    // read), so importing it back here would create a circular dependency.
    TypeOrmModule.forFeature([RecurringTransaction, Expense, Group]),
    GroupHasUsersModule,
    SubscriptionsModule,
    NotificationsModule,
    CurrenciesModule,
    LinkedIdsModule,
  ],
  controllers: [RecurringTransactionsController],
  providers: [RecurringTransactionsService],
  exports: [RecurringTransactionsService],
})
export class RecurringTransactionsModule {}
