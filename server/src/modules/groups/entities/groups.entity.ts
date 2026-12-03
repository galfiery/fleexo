import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

import { User } from 'src/modules/users/entities/users.entity';
import { Currency } from 'src/modules/currencies/entities/currency.entity';

@Entity({ name: 'groups' })
export class Group {
    @PrimaryColumn({ type: 'char', length: 36 })
    id: string;

    @Column({ type: 'varchar', length: 255 })
    name: string;

    @Column({ type: 'varchar', length: 191 })
    icon: string;

    @Column({ type: 'varchar', length: 25 })
    color: string;

    @Column({ type: 'varchar', length: 255, nullable: true })
    description?: string;

    @Column({ name: 'currency_id', type: 'char', length: 36 })
    currencyId: string;
  
    @ManyToOne(() => Currency)
    @JoinColumn({ name: 'currency_id' })
    currency: Currency;

    @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
    updatedAt: Date;

    @Column({ name: 'owner_id', type: 'char', length: 36 })
    ownerId: string;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'owner_id' })
    owner: User;
}