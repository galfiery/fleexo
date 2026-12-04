import { User } from 'src/modules/users/entities/users.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { BillingPeriod, SubscriptionStatus } from '../dto/subscription.dto';

/**
 * The latest known state of a user's subscription, kept in sync from
 * RevenueCat webhook events (see SubscriptionsService.handleWebhookEvent).
 * One row per user — RevenueCat is the source of truth for entitlements,
 * this table only mirrors it so the backend can resolve a user's plan
 * without calling out to RevenueCat on every request.
 */
@Entity({ name: 'subscriptions' })
export class Subscription {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'char', length: 36, unique: true })
  userId: string;

  /**
   * RevenueCat's store product identifier (e.g. `fleexo_premium_monthly`) —
   * NOT a foreign key. The live column predates RevenueCat and was a
   * `char(36)` FK into a since-removed `plans` table; it must be migrated
   * to `varchar(100)` for this to fit (see the migration this entity
   * assumes — a `char(36)` column truncates/rejects any real product id).
   */
  @Column({ name: 'plan_id', type: 'varchar', length: 100 })
  planId: string;

  @Column({ type: 'varchar', length: 255 })
  status: SubscriptionStatus;

  @Column({
    name: 'payment_provider',
    type: 'varchar',
    length: 255,
    default: 'revenuecat',
  })
  paymentProvider: string;

  @Column({ name: 'provider_sub_id', type: 'varchar', length: 255 })
  providerSubId: string;

  /**
   * The payment provider's raw customer/app-user identifier (e.g.
   * RevenueCat's `app_user_id`) as last seen for this user — kept purely for
   * support/debugging (looking this row up in the RevenueCat dashboard).
   * NEVER used as `user_id`: that column is always our internal UUID. Can be
   * a `$RCAnonymousID:...` value if the only events seen so far predate the
   * user being identified to RevenueCat.
   */
  @Column({
    name: 'provider_app_user_id',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  providerAppUserId: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  store: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  environment: string | null;

  @Column({
    name: 'billing_period',
    type: 'varchar',
    length: 10,
    nullable: true,
  })
  billingPeriod: BillingPeriod | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  price: number | null;

  @Column({ type: 'varchar', length: 3, nullable: true })
  currency: string | null;

  @Column({ name: 'started_at', type: 'timestamp' })
  startedAt: Date;

  @Column({ name: 'current_period_end', type: 'timestamp' })
  currentPeriodEnd: Date;

  @Column({ name: 'canceled_at', type: 'timestamp', nullable: true })
  canceledAt: Date | null;

  /**
   * Timestamp (RevenueCat's `event_timestamp_ms`) of the most recent webhook
   * event actually applied to this row. Lets handleWebhookEvent detect and
   * ignore a late/out-of-order delivery that would otherwise clobber newer
   * state with older data — RevenueCat does not guarantee in-order delivery.
   * Left untouched by the /reconcile self-heal path, which isn't driven by a
   * single dated event.
   */
  @Column({ name: 'last_event_at', type: 'timestamp', nullable: true })
  lastEventAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;
}
