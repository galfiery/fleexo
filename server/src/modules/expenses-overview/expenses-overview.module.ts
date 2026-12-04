import { Module } from '@nestjs/common';
import { ExpensesOverviewService } from './expenses-overview.service';
import { ExpensesOverviewController } from './expenses-overview.controller';
import { ExpensesModule } from '../expenses/expenses.module';
import { UsersModule } from '../users/users.module';
import { FileExportModule } from '../file-export/file-export.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';

@Module({
  imports: [ExpensesModule, UsersModule, FileExportModule, SubscriptionsModule],
  providers: [ExpensesOverviewService],
  controllers: [ExpensesOverviewController],
})
export class ExpensesOverviewModule {}
