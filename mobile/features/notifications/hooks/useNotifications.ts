import { useAuthStore } from "@/features/auth/hooks/useAuthStore";
import { queryKeys } from "@/services/queryKeys";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import NotificationsService from "../services/notifications.service";

// No push notifications and no websocket — polling is the only way either
// of these ever updates while the app is open without the user acting
// (opening the panel, marking something read).
const UNREAD_COUNT_POLL_MS = 45_000;
// Shorter, since this one only runs while the panel is actually open (see
// `enabled` below) — not a constant background cost like the count poll.
const LIST_POLL_MS = 15_000;

/** Always-on: feeds the header bell's badge from anywhere in the app. */
export function useUnreadNotificationsCount() {
  const userId = useAuthStore((state) => state.user?.id ?? null);

  return useQuery({
    queryKey: queryKeys.notifications.unreadCount,
    queryFn: () => NotificationsService.getUnreadCount(),
    enabled: !!userId,
    refetchInterval: UNREAD_COUNT_POLL_MS,
  });
}

/** Only fetched while the dropdown panel is actually open (`enabled`) —
 * there's no reason to keep the full list warm in the background. Polls
 * while open so newly-arrived notifications appear without the user having
 * to close and reopen the panel. Keyed by the current UI language so
 * switching languages mid-session re-fetches already-translated messages
 * instead of showing stale ones. */
export function useNotificationsQuery(enabled: boolean) {
  const { i18n } = useTranslation();
  const userId = useAuthStore((state) => state.user?.id ?? null);

  return useQuery({
    queryKey: queryKeys.notifications.list(i18n.language),
    queryFn: () => NotificationsService.getAll(i18n.language),
    enabled: !!userId && enabled,
    refetchInterval: enabled ? LIST_POLL_MS : false,
    // Every open should show the latest, not whatever happened to still be
    // "fresh" under the app's global 5-minute staleTime — the panel is only
    // ever mounted while someone is actually looking at it.
    staleTime: 0,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => NotificationsService.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => NotificationsService.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}
