import { User } from 'src/modules/users/entities/users.entity';
import { Wallet } from 'src/modules/wallets/entities/wallet.entity';
import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

@Entity({ name: 'expense_categories' })
export class ExpenseCategory {
  @PrimaryColumn({ type: 'char', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 45 })
  code: string;

  @Column({ type: 'varchar', length: 45 })
  description: string;

  @Column({ name: 'is_income', type: 'tinyint', width: 1, nullable: true })
  isIncome?: boolean;

  @Column({ name: 'owner_id', type: 'char', length: 36, nullable: true })
  ownerId?: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @Column({ name: 'wallet_id', type: 'char', length: 36, nullable: true })
  walletId?: string;

  @ManyToOne(() => Wallet)
  @JoinColumn({ name: 'wallet_id' })
  wallet?: Wallet;

  @Column({ type: 'varchar', length: 191 })
  icon: string;

  @Column({ type: 'varchar', length: 25 })
  color: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
