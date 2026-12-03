/**
 * Every value doubles as the leaf i18n key under the `notifications`
 * namespace (see src/i18n/{lang}/notifications.json) — e.g.
 * GROUP_MEMBER_JOINED = 'group.memberJoined' is translated via
 * `i18n.translate('notifications.group.memberJoined', { lang, args })`.
 * ADMIN_BROADCAST is the one exception: it's never looked up in the i18n
 * files — its text comes straight from the notification's own `params`
 * (see NotificationsService.render).
 */
export enum NotificationType {
    GROUP_MEMBER_JOINED = 'group.memberJoined',
    GROUP_MEMBER_ADDED = 'group.memberAdded',
    GROUP_MEMBER_LEFT = 'group.memberLeft',
    GROUP_OWNERSHIP_TRANSFERRED = 'group.ownershipTransferred',
    GROUP_EXPENSE_ADDED = 'group.expenseAdded',
    GROUP_EXPENSE_DELETED = 'group.expenseDeleted',
    GROUP_DELETED = 'group.deleted',
    PREMIUM_ACTIVATED = 'premium.activated',
    RECURRING_DEACTIVATED_PREMIUM = 'recurring.deactivatedPremium',
    BUDGET_THRESHOLD_WARNING = 'budget.thresholdWarning',
    MONTHLY_EXPENSE_LIMIT_EXCEEDED = 'expense.monthlyLimitExceeded',
    ADMIN_BROADCAST = 'admin.broadcast',
}

/** Interpolation values for a notification's message template. Every value
 * must already be a display-ready string (e.g. a pre-formatted amount like
 * "€12.50", not a raw number) — the i18n formatter only does string
 * substitution, no number/currency/date formatting of its own. */
export type NotificationParams = Record<string, string>;

/** Only used for `ADMIN_BROADCAST` — one message per supported language,
 * keyed by language code (e.g. "en", "it"). Written directly via a SQL
 * INSERT (see the admin-broadcast query templates), not through any API. */
export interface AdminBroadcastParams {
    translations: Record<string, string>;
}

/** A notification as returned to the client — already rendered into plain
 * text in the language the caller asked for via `?lang=`. */
export interface NotificationView {
    id: string;
    type: NotificationType;
    message: string;
    isRead: boolean;
    createdAt: Date;
}

export interface UnreadCountResponse {
    count: number;
}
