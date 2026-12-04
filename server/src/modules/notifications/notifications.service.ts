import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, MoreThanOrEqual, Repository } from 'typeorm';
import { I18nService } from 'nestjs-i18n';
import { v4 as uuidv4 } from 'uuid';

import { Notification } from './entities/notification.entity';
import {
  AdminBroadcastParams,
  NotificationParams,
  NotificationType,
  NotificationView,
  UnreadCountResponse,
} from './dto/notification.dto';

const NOTIFICATIONS_LIMIT = 100;
const DEFAULT_LANG = 'en';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationsRepo: Repository<Notification>,
    private readonly i18n: I18nService,
  ) {}

  /**
   * Notifies a single user. Accepts an optional `manager` so callers that
   * are already inside a transaction (e.g. GroupHasUsersService's ownership
   * transfer) can enroll the notification in it, instead of it landing even
   * if the surrounding operation later rolls back.
   */
  async create(
    userId: string,
    type: NotificationType,
    params?: NotificationParams,
    manager?: EntityManager,
  ): Promise<void> {
    await this.createForUsers([userId], type, params, manager);
  }

  /** Fans a single event out to many recipients as one row per user — see
   * NotificationsController for why: it's what lets a plain SQL INSERT do
   * an admin broadcast without any application code involved. */
  async createForUsers(
    userIds: string[],
    type: NotificationType,
    params?: NotificationParams,
    manager?: EntityManager,
  ): Promise<void> {
    const uniqueUserIds = [...new Set(userIds)];
    if (!uniqueUserIds.length) return;

    const repo = manager
      ? manager.getRepository(Notification)
      : this.notificationsRepo;
    const now = new Date();

    const rows = uniqueUserIds.map((userId) =>
      repo.create({
        id: uuidv4(),
        userId,
        type,
        params: params ?? null,
        isRead: false,
        readAt: null,
        createdAt: now,
      }),
    );

    await repo.insert(rows);
  }

  /** Used by callers that need to fire a notification at most once within a
   * time window (e.g. one MONTHLY_EXPENSE_LIMIT_EXCEEDED per calendar
   * month) without a dedicated tracking table — this table's own rows
   * already record when the last one went out. */
  async existsSince(
    userId: string,
    type: NotificationType,
    since: Date,
  ): Promise<boolean> {
    return this.notificationsRepo.exists({
      where: { userId, type, createdAt: MoreThanOrEqual(since) },
    });
  }

  async findForUser(userId: string, lang: string): Promise<NotificationView[]> {
    const rows = await this.notificationsRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: NOTIFICATIONS_LIMIT,
    });

    return Promise.all(rows.map((row) => this.render(row, lang)));
  }

  async getUnreadCount(userId: string): Promise<UnreadCountResponse> {
    const count = await this.notificationsRepo.count({
      where: { userId, isRead: false },
    });
    return { count };
  }

  async markAsRead(userId: string, id: string): Promise<void> {
    const result = await this.notificationsRepo.update(
      { id, userId, isRead: false },
      { isRead: true, readAt: new Date() },
    );

    // Already read, or not found — either way there's nothing more to do;
    // only a mismatched id/userId (someone else's notification) is a real
    // error, and update() can't tell those two cases apart on affected: 0.
    // A quick existence check keeps this honest without complicating the
    // common (already-read) path with an extra query on every call.
    if (result.affected === 0) {
      const exists = await this.notificationsRepo.exists({
        where: { id, userId },
      });
      if (!exists) throw new NotFoundException('Notification not found');
    }
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationsRepo.update(
      { userId, isRead: false },
      { isRead: true, readAt: new Date() },
    );
  }

  private async render(
    row: Notification,
    lang: string,
  ): Promise<NotificationView> {
    const message =
      row.type === NotificationType.ADMIN_BROADCAST
        ? this.renderBroadcast(row.params as AdminBroadcastParams | null, lang)
        : await this.i18n.translate(`notifications.${row.type}`, {
            lang,
            args: (row.params as NotificationParams) ?? {},
          });

    return {
      id: row.id,
      type: row.type,
      message,
      isRead: row.isRead,
      createdAt: row.createdAt,
    };
  }

  private renderBroadcast(
    params: AdminBroadcastParams | null,
    lang: string,
  ): string {
    const translations = params?.translations ?? {};
    return (
      translations[lang] ??
      translations[DEFAULT_LANG] ??
      Object.values(translations)[0] ??
      ''
    );
  }
}
