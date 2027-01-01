"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import type { NotificationItem, PaginatedResponse } from "@/lib/types/api";
import { formatDateTime } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const unreadQuery = useQuery({
    queryKey: queryKeys.notifications.unread,
    queryFn: () =>
      apiFetch<PaginatedResponse<NotificationItem>>(
        "/api/notifications/my?unread=true&limit=5",
      ),
  });
  const notifications = unreadQuery.data?.data ?? [];
  const total = unreadQuery.data?.meta.total ?? 0;

  const invalidateNotifications = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });

  const markReadMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/notifications/${id}/read`, { method: "POST" }),
    onSuccess: invalidateNotifications,
  });

  const markAllReadMutation = useMutation({
    mutationFn: () =>
      apiFetch("/api/notifications/read-all", { method: "POST" }),
    onSuccess: invalidateNotifications,
  });

  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-label={`Notifications${total ? `, ${total} unread` : ""}`} className="relative rounded-lg p-2 hover:bg-surface-muted">
        <Bell size={20} />
        {total > 0 && <span className="absolute right-1 top-1 size-2 rounded-full bg-overdue" />}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-80 rounded-xl border border-border bg-surface p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between">
            <strong className="text-sm">Notifications</strong>
            <button type="button" onClick={() => markAllReadMutation.mutate()} disabled={markAllReadMutation.isPending} className="inline-flex items-center gap-1 text-xs text-primary disabled:opacity-50"><CheckCheck size={14} /> Mark all read</button>
          </div>
          {unreadQuery.isPending ? (
            <p className="py-6 text-center text-sm text-neutral">Loading notifications...</p>
          ) : unreadQuery.isError ? (
            <p className="py-6 text-center text-sm text-overdue">Notifications could not be loaded.</p>
          ) : notifications.length === 0 ? (
            <p className="py-6 text-center text-sm text-neutral">No unread notifications</p>
          ) : notifications.map((notification) => (
            <button type="button" key={notification.id} onClick={() => markReadMutation.mutate(notification.id)} disabled={markReadMutation.isPending} className="block w-full rounded-lg p-2 text-left hover:bg-surface-muted disabled:opacity-50">
              <p className="text-sm font-medium">{notification.title}</p>
              <p className="line-clamp-2 text-xs text-neutral">{notification.message}</p>
              <p className="mt-1 text-xs text-neutral">{formatDateTime(notification.createdAt)}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
