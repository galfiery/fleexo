import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Wallet } from '../wallets/entities/wallet.entity';
import { Budget } from '../budgets/entities/budget.entity';
import { ExpenseCategory } from '../expense-categories/entities/expense-category.entity';
import { OwnershipService } from './ownership.service';

// A leaf module: repositories only, no other domain module imported, so
// it never takes part in a circular dependency.
@Module({
  imports: [TypeOrmModule.forFeature([Wallet, Budget, ExpenseCategory])],
  providers: [OwnershipService],
  exports: [OwnershipService],
})
export class OwnershipModule {}
