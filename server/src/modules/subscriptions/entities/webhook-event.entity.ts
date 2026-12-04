import { User } from 'src/modules/users/entities/users.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { WebhookEventStatus } from '../dto/subscription.dto';

/**
 * Append-only ledger of every inbound payment-provider webhook delivery
 * (RevenueCat today; the shape is provider-agnostic so Stripe/Google
 * Play/App Store can reuse it later via a different `provider` value).
 *
 * Exists because `subscriptions` requires a non-null `user_id` by design —
 * a per-provider event that can't be resolved to a real user has nowhere
 * safe to land there. This table gives three things `subscriptions` alone
 * can't: idempotency (unique on provider + provider_event_id, so a
 * redelivered webhook is a no-op instead of reprocessed), out-of-order
 * protection context, and a recovery trail for malformed/unresolvable
 * events (via `payload` + `error_message`) instead of silently dropping
 * them.
 */
@Entity({ name: 'webhook_events' })
export class WebhookEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50 })
  provider: string;

  /** The provider's own id for this event delivery — what actually makes
   * this table an idempotency ledger; see the unique index in the
   * migration SQL. */
  @Column({ name: 'provider_event_id', type: 'varchar', length: 255 })
  providerEventId: string;

  @Column({ name: 'event_type', type: 'varchar', length: 100 })
  eventType: string;

  /**
   * The provider's raw customer/app-user id exactly as received — may be
   * our internal UUID, a RevenueCat `$RCAnonymousID:...`, or anything else
   * a provider sends. Stored only for audit/support lookup; NEVER treated
   * as an internal user id. `userId` below is the resolved identity (or
   * null when it couldn't be resolved).
   */
  @Column({
    name: 'raw_app_user_id',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  rawAppUserId: string | null;

  @Column({ name: 'user_id', type: 'char', length: 36, nullable: true })
  userId: string | null;

  @Column({ type: 'varchar', length: 20 })
  status: WebhookEventStatus;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string | null;

  /** The raw event body, kept so an unresolved/failed event can be
   * inspected or manually replayed later instead of being lost once the
   * HTTP request that carried it is gone. */
  @Column({ type: 'json', nullable: true })
  payload: Record<string, unknown> | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ name: 'processed_at', type: 'timestamp', nullable: true })
  processedAt: Date | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user: User | null;
}
