import { Currency } from 'src/modules/currencies/entities/currency.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
  Index,
} from 'typeorm';

@Entity({ name: 'users' })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'first_name', length: 100 })
  firstName: string;

  @Column({ name: 'last_name', length: 100 })
  lastName: string;

  @Column({ unique: true })
  email: string;

  @Column({ name: 'alias', type: 'varchar', length: 200, nullable: true })
  alias: string;

  @Column({ name: 'currency_id', type: 'char', length: 36 })
  currencyId: string;

  @OneToOne(() => Currency)
  @JoinColumn({ name: 'currency_id' })
  currency: Currency;

  @Column()
  password: string;

  @Index('users_google_id_unique', { unique: true })
  @Column({ name: 'google_id', type: 'varchar', nullable: true })
  googleId: string | null;

  @Index('users_apple_id_unique', { unique: true })
  @Column({ name: 'apple_id', type: 'varchar', nullable: true })
  appleId: string | null;

  @Column({ name: 'app_version', type: 'varchar', length: 20, nullable: true })
  appVersion: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  /**
   * Signed into every access token as `tv`: incrementing it revokes all the
   * tokens issued before (password reset or change).
   */
  @Column({ name: 'token_version', type: 'int', default: 0 })
  tokenVersion: number;
}
