import { Budget } from 'src/modules/budgets/entities/budget.entity';
import { Currency } from 'src/modules/currencies/entities/currency.entity';
import { ExpenseCategory } from 'src/modules/expense-categories/entities/expense-category.entity';
import { Group } from 'src/modules/groups/entities/groups.entity';
import { RecurringTransaction } from 'src/modules/recurring-transactions/entities/recurring-transaction.entity';
import { User } from 'src/modules/users/entities/users.entity';
import { Wallet } from 'src/modules/wallets/entities/wallet.entity';
import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity({ name: 'expenses' })
export class Expense {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 255, nullable: true })
    description?: string;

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

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    amount: number;

    @Column({ name: 'is_income', type: 'tinyint', width: 1, nullable: true })
    isIncome: boolean;

    @Column({ name: 'currency_id', type: 'char', length: 36 })
    currencyId: string;

    @ManyToOne(() => Currency)
    @JoinColumn({ name: 'currency_id' })
    currency: Currency;

    @Column({ type: 'date' })
    date: string;

    @Column({ name: 'group_id', type: 'char', length: 36, nullable: true })
    groupId?: string;

    @ManyToOne(() => Group, { nullable: true })
    @JoinColumn({ name: 'group_id' })
    group?: Group;

    // `| null` (not just `?:`) because clearing an expense's budget is a
    // real, intentional operation (unchecking "add to budget" in
    // ExpenseForm) that sets this column to SQL NULL, not just "omitted".
    @Column({ name: 'budget_id', type: 'char', length: 36, nullable: true })
    budgetId?: string | null;

    @ManyToOne(() => Budget, { nullable: true })
    @JoinColumn({ name: 'budget_id' })
    budget?: Budget;

    // `| null` for the same reason as budgetId above — IncomeForm can
    // explicitly send `walletId: null`.
    @Column({ name: 'wallet_id', type: 'char', length: 36, nullable: true })
    walletId?: string | null;

    @ManyToOne(() => Wallet, { nullable: true })
    @JoinColumn({ name: 'wallet_id' })
    wallet?: Wallet;

    @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
    updatedAt: Date;

    @Column({ name: 'is_recurrent', type: 'tinyint', width: 1 })
    isRecurrent: boolean;

    // `| null` (not just `?:`) — RecurringTransactionsService.remove()
    // explicitly nulls this out to detach generated expenses from a
    // template being permanently deleted, and TypeORM's Repository.update()
    // treats an `undefined` value as "leave this column alone", not
    // "set to NULL", so the explicit null is load-bearing.
    @Column({ name: 'recurring_transaction_id', type: 'char', length: 36, nullable: true })
    recurringTransactionId?: string | null;

    @ManyToOne(() => RecurringTransaction, { nullable: true })
    @JoinColumn({ name: 'recurring_transaction_id' })
    recurringTransaction?: RecurringTransaction;
}
