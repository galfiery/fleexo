import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { AuthModule } from './modules/auth/auth.module';
import { ExpensesModule } from './modules/expenses/expenses.module';
import { GroupsModule } from './modules/groups/groups.module';
import { GroupHasUsersModule } from './modules/group-has-users/group-has-users.module';
import { ExpenseCategoriesModule } from './modules/expense-categories/expense-categories.module';
import { ExpenseHasUserModule } from './modules/expense-has-users/expense-has-users.module';
import { ExpensesOverviewModule } from './modules/expenses-overview/expenses-overview.module';
import { UserSettingsModule } from './modules/user-settings/user-settings.module';
import { WalletsModule } from './modules/wallets/wallets.module';
import { CurrenciesModule } from './modules/currencies/currencies.module';
import { FileExportModule } from './modules/file-export/file-export.module';
import { I18nModule, AcceptLanguageResolver, QueryResolver } from 'nestjs-i18n';
import * as path from 'path';
import { MailModule } from './modules/mail/mail.module';
import { BudgetsModule } from './modules/budgets/budgets.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { RecurringTransactionsModule } from './modules/recurring-transactions/recurring-transactions.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { NotificationsModule } from './modules/notifications/notifications.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env.${process.env.NODE_ENV || 'local'}`,
    }),

    I18nModule.forRoot({
      fallbackLanguage: 'en',
      loaderOptions: {
        path: path.join(__dirname, '/i18n/'),
        watch: true,
      },
      resolvers: [
        { use: AcceptLanguageResolver, options: ['accept-language'] },
        new QueryResolver(['lang', 'locale']),
      ],
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        return {
          type: 'mysql',
          host: config.get<string>('DB_HOST'),
          port: Number(config.get('DB_PORT')),
          username: config.get<string>('DB_USERNAME'),
          password: config.get<string>('DB_PASSWORD'),
          database: config.get<string>('DB_DATABASE'),

          autoLoadEntities: true,

          // The schema is managed by Prisma Migrate (see prisma/), never by TypeORM.
          synchronize: false,

          // SSL (Railway / Render)
          ssl:
            config.get('DB_SSL') === 'true'
              ? { rejectUnauthorized: false }
              : false,
        };
      },
    }),

    AuthModule,
    ExpensesModule,
    GroupsModule,
    GroupHasUsersModule,
    ExpenseCategoriesModule,
    ExpenseHasUserModule,
    ExpensesOverviewModule,
    UserSettingsModule,
    WalletsModule,
    CurrenciesModule,
    FileExportModule,
    MailModule,
    BudgetsModule,
    FeedbackModule,
    RecurringTransactionsModule,
    SubscriptionsModule,
    NotificationsModule,
  ],
})
export class AppModule {}
