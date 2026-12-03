import { Expense } from 'src/modules/expenses/entities/expense.entity';
import { Group } from 'src/modules/groups/entities/groups.entity';
import { User } from 'src/modules/users/entities/users.entity';
import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';


@Entity({ name: 'expense_has_users' })
export class ExpenseHasUsers {
    @PrimaryColumn({ type: 'char', length: 36 })
    id: string;

    @Column({ name: 'user_id', type: 'char', length: 36 })
    userId: string;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'user_id' })
    user: User;

    @Column({ name: 'expense_id', type: 'char', length: 36 })
    expenseId: string;

    @ManyToOne(() => Expense)
    @JoinColumn({ name: 'expense_id' })
    expense: Expense;

    @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
    updatedAt: Date;
}
