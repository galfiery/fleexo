import { ExpenseCategory } from 'src/modules/expense-categories/entities/expense-category.entity';
import { User } from 'src/modules/users/entities/users.entity';
import { Wallet } from 'src/modules/wallets/entities/wallet.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('budgets')
export class Budget {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'owner_id', type: 'char', length: 36 })
  ownerId: string;

  @Column({ name: 'wallet_id', type: 'char', length: 36 })
  walletId: string;

  @Column({ name: 'category_id', type: 'char', length: 36 })
  categoryId: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column({ type: 'varchar', length: 255 })
  frequency: string;

  @Column({ name: 'start_date', type: 'date' })
  startDate: Date;

  @Column({ name: 'end_date', type: 'date' })
  endDate: Date;

  @Column({ type: 'varchar', length: 255 })
  type: string;

  @Column({ name: 'day_of_week', type: 'tinyint', width: 1, nullable: true })
  dayOfWeek: number | null;

  @Column({ name: 'day_of_month', type: 'tinyint', width: 2, nullable: true })
  dayOfMonth: number | null;

  @Column({ name: 'threshold_notified', type: 'tinyint', width: 1, default: 0 })
  thresholdNotified: boolean;

  // Mirrors recurring_transactions.is_active exactly (same semantics: a
  // paused budget stops auto-renewing into a new period, see
  // BudgetsService.maybeRenewBudget/pause/resume) rather than introducing a
  // second status representation.
  @Column({ name: 'is_active', type: 'tinyint', width: 1, default: 1 })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @ManyToOne(() => Wallet)
  @JoinColumn({ name: 'wallet_id' })
  wallet: Wallet;

  @ManyToOne(() => ExpenseCategory)
  @JoinColumn({ name: 'category_id' })
  category: ExpenseCategory;
}
