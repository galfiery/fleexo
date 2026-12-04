import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

/**
 * A single-use invitation to a group. Only the SHA-256 of the token is
 * stored: the token itself exists only in the shared link.
 */
@Entity({ name: 'group_invites' })
export class GroupInvite {
  @PrimaryColumn({ type: 'char', length: 36 })
  id: string;

  @Column({ name: 'group_id', type: 'char', length: 36 })
  groupId: string;

  @Column({ name: 'created_by', type: 'char', length: 36 })
  createdBy: string;

  @Column({ name: 'token_hash', type: 'char', length: 64 })
  tokenHash: string;

  @Column({ name: 'expires_at', type: 'timestamp' })
  expiresAt: Date;

  @Column({ name: 'used_at', type: 'timestamp', nullable: true })
  usedAt: Date | null;

  @Column({ name: 'used_by', type: 'char', length: 36, nullable: true })
  usedBy: string | null;

  @Column({ name: 'revoked_at', type: 'timestamp', nullable: true })
  revokedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;
}
