import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';


@Entity({ name: 'user_settings' })
export class UserSettings {
  @PrimaryColumn({ type: 'char', length: 36 })
  id: string;

  @Column({ name: 'weekly_budget', type: 'decimal', precision: 10, scale: 2 })
  weeklyBudget: number;

  @Column({ name: 'monthly_budget', type: 'decimal', precision: 10, scale: 2 })
  monthlyBudget: number;

  @Column({ name: 'yearly_budget', type: 'decimal', precision: 10, scale: 2 })
  yearlyBudget: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
