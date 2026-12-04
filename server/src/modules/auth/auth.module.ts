import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersModule } from '../users/users.module';
import { PassportModule } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { getJwtSecret } from './jwt-secret';
import { ThrottlerModule } from '@nestjs/throttler';
import { AUTH_THROTTLERS } from './auth-throttling';
import { JwtStrategy } from './strategies/jwt.strategy';
import { WalletsModule } from '../wallets/wallets.module';
import { ExpensesModule } from '../expenses/expenses.module';
import { GroupsModule } from '../groups/groups.module';
import { GroupHasUsersModule } from '../group-has-users/group-has-users.module';
import { ExpenseCategoriesModule } from '../expense-categories/expense-categories.module';
import { ExpenseHasUserModule } from '../expense-has-users/expense-has-users.module';
import { MailModule } from '../mail/mail.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PasswordResetToken } from './entities/password-reset-token.entity';
import { EmailVerificationToken } from './entities/email-verification-token.entity';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';

@Module({
  imports: [
    UsersModule,
    WalletsModule,
    ExpensesModule,
    GroupsModule,
    GroupHasUsersModule,
    ExpenseHasUserModule,
    ExpenseCategoriesModule,
    WalletsModule,
    PassportModule,
    MailModule,
    SubscriptionsModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: getJwtSecret(config),
        signOptions: { expiresIn: '60d' },
      }),
    }),
    ThrottlerModule.forRoot(AUTH_THROTTLERS),
    TypeOrmModule.forFeature([PasswordResetToken, EmailVerificationToken]),
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
