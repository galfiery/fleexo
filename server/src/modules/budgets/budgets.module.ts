import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Budget } from './entities/budget.entity';
import { BudgetsService } from './budgets.service';
import { BudgetsController } from './budgets.controller';
import { UsersModule } from '../users/users.module';
import { WalletsModule } from '../wallets/wallets.module';
import { ExpensesModule } from '../expenses/expenses.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { LinkedIdsModule } from '../linked-ids/linked-ids.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Budget]),
    UsersModule,
    forwardRef(() => WalletsModule),
    NotificationsModule,
    LinkedIdsModule,
    forwardRef(() => ExpensesModule),
  ],
  controllers: [BudgetsController],
  providers: [BudgetsService],
  exports: [BudgetsService],
})
export class BudgetsModule {}
