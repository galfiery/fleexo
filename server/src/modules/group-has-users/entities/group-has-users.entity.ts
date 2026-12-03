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


@Entity({ name: 'group_has_users' })
export class GroupHasUsers {
    @PrimaryColumn({ type: 'char', length: 36 })
    id: string;

    @Column({ name: 'group_id', type: 'char', length: 36 })
    groupId: string;

    @ManyToOne(() => Group)
    @JoinColumn({ name: 'group_id' })
    group: Group;

    @Column({ name: 'user_id', type: 'char', length: 36 })
    userId: string;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'user_id' })
    user: User;

    @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
    updatedAt: Date;
}
