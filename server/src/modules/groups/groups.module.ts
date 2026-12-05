import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Group } from './entities/groups.entity';
import { GroupsController } from './groups.controller';
import { GroupsService } from './groups.service';
import { GroupHasUsersModule } from '../group-has-users/group-has-users.module';
import { UsersModule } from '../users/users.module';
import { ExpensesModule } from '../expenses/expenses.module';
import { ExpenseHasUserModule } from '../expense-has-users/expense-has-users.module';
import { CurrenciesModule } from '../currencies/currencies.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { GroupInvitesModule } from '../group-invites/group-invites.module';
import { ExpenseCategoriesModule } from '../expense-categories/expense-categories.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Group]),
    UsersModule,
    GroupHasUsersModule,
    ExpensesModule,
    ExpenseHasUserModule,
    CurrenciesModule,
    NotificationsModule,
    GroupInvitesModule,
    ExpenseCategoriesModule,
  ],
  controllers: [GroupsController],
  providers: [GroupsService],
  exports: [GroupsService],
})
export class GroupsModule {}
