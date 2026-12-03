// Mirrors Backend/fleexo-server/src/modules/notifications/dto/notification.dto.ts
export enum NotificationType {
  GROUP_MEMBER_JOINED = "group.memberJoined",
  GROUP_MEMBER_ADDED = "group.memberAdded",
  GROUP_MEMBER_LEFT = "group.memberLeft",
  GROUP_OWNERSHIP_TRANSFERRED = "group.ownershipTransferred",
  GROUP_EXPENSE_ADDED = "group.expenseAdded",
  GROUP_EXPENSE_DELETED = "group.expenseDeleted",
  GROUP_DELETED = "group.deleted",
  PREMIUM_ACTIVATED = "premium.activated",
  RECURRING_DEACTIVATED_PREMIUM = "recurring.deactivatedPremium",
  BUDGET_THRESHOLD_WARNING = "budget.thresholdWarning",
  MONTHLY_EXPENSE_LIMIT_EXCEEDED = "expense.monthlyLimitExceeded",
  ADMIN_BROADCAST = "admin.broadcast",
}

/** Already rendered into plain text server-side, in whichever language the
 * request's `?lang=` asked for — no client-side translation needed. */
export interface NotificationView {
  id: string;
  type: NotificationType;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface UnreadCountResponse {
  count: number;
}
