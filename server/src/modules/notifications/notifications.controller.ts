import { Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/users.entity';
import { NotificationsService } from './notifications.service';
import { NotificationView, UnreadCountResponse } from './dto/notification.dto';

/**
 * There is no admin-facing endpoint here on purpose. Sending a broadcast
 * (to all users, or to a specific group's members) is done with a direct
 * SQL INSERT against this table — one row per recipient, type
 * 'admin.broadcast', params = {"translations": {"en": "...", "it": "...",
 * ...}}. See the query templates handed over alongside this feature. That
 * keeps this controller — and everything reachable over the network —
 * scoped to "read your own notifications", which is all a client ever
 * needs.
 */
@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
    constructor(private readonly notificationsService: NotificationsService) {}

    @Get()
    getAll(
        @CurrentUser() user: User,
        @Query('lang') lang: string = 'en',
    ): Promise<NotificationView[]> {
        return this.notificationsService.findForUser(user.id, lang);
    }

    @Get('unread-count')
    getUnreadCount(@CurrentUser() user: User): Promise<UnreadCountResponse> {
        return this.notificationsService.getUnreadCount(user.id);
    }

    @Patch(':id/read')
    markAsRead(@CurrentUser() user: User, @Param('id') id: string): Promise<void> {
        return this.notificationsService.markAsRead(user.id, id);
    }

    @Patch('read-all')
    markAllAsRead(@CurrentUser() user: User): Promise<void> {
        return this.notificationsService.markAllAsRead(user.id);
    }
}
