import { Budget } from 'src/modules/budgets/entities/budget.entity';
import { Currency } from 'src/modules/currencies/entities/currency.entity';
import { ExpenseCategory } from 'src/modules/expense-categories/entities/expense-category.entity';
import { Group } from 'src/modules/groups/entities/groups.entity';
import { User } from 'src/modules/users/entities/users.entity';
import { Wallet } from 'src/modules/wallets/entities/wallet.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

export type RecurrenceFrequency = 'daily' | 'weekly' | 'monthly';

@Entity({ name: 'recurring_transactions' })
export class RecurringTransaction {
  @PrimaryColumn({ type: 'char', length: 36 })
  id: string;

  @Column({ name: 'owner_id', type: 'char', length: 36 })
  ownerId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @Column({ name: 'category_id', type: 'char', length: 36 })
  categoryId: string;

  @ManyToOne(() => ExpenseCategory)
  @JoinColumn({ name: 'category_id' })
  category: ExpenseCategory;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description?: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column({ name: 'is_income', type: 'tinyint', width: 1, default: 0 })
  isIncome: boolean;

  @Column({ name: 'currency_id', type: 'char', length: 36 })
  currencyId: string;

  @ManyToOne(() => Currency)
  @JoinColumn({ name: 'currency_id' })
  currency: Currency;

  @Column({ name: 'wallet_id', type: 'char', length: 36, nullable: true })
  walletId?: string;

  @ManyToOne(() => Wallet, { nullable: true })
  @JoinColumn({ name: 'wallet_id' })
  wallet?: Wallet;

  @Column({ name: 'group_id', type: 'char', length: 36, nullable: true })
  groupId?: string;

  @ManyToOne(() => Group, { nullable: true })
  @JoinColumn({ name: 'group_id' })
  group?: Group;

  @Column({ name: 'budget_id', type: 'char', length: 36, nullable: true })
  budgetId?: string;

  @ManyToOne(() => Budget, { nullable: true })
  @JoinColumn({ name: 'budget_id' })
  budget?: Budget;

  @Column({ type: 'varchar', length: 20 })
  frequency: RecurrenceFrequency;

  // Anchor date: the first occurrence, and (for monthly) the day-of-month to preserve.
  @Column({ name: 'start_date', type: 'date' })
  startDate: Date;

  // Next scheduled occurrence date still to be generated.
  @Column({ name: 'next_occurrence_date', type: 'date' })
  nextOccurrenceDate: Date;

  // Soft "stop" flag — disabling recurrence never deletes already-generated expenses.
  @Column({ name: 'is_active', type: 'tinyint', width: 1, default: 1 })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
