"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import type { NotificationItem, PaginatedResponse } from "@/lib/types/api";
import { formatDateTime } from "@/lib/format";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    const response = await apiFetch<PaginatedResponse<NotificationItem>>(
      "/api/notifications/my?unread=true&limit=5",
    );
    setNotifications(response.data);
    setTotal(response.meta.total);
  }, []);

  useEffect(() => {
    let active = true;
    void apiFetch<PaginatedResponse<NotificationItem>>(
      "/api/notifications/my?unread=true&limit=5",
    ).then((response) => {
      if (active) {
        setNotifications(response.data);
        setTotal(response.meta.total);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function markRead(id: string) {
    await apiFetch(`/api/notifications/${id}/read`, { method: "POST" });
    await load();
  }

  async function markAllRead() {
    await apiFetch("/api/notifications/read-all", { method: "POST" });
    await load();
  }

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
            <button type="button" onClick={markAllRead} className="inline-flex items-center gap-1 text-xs text-primary"><CheckCheck size={14} /> Mark all read</button>
          </div>
          {notifications.length === 0 ? (
            <p className="py-6 text-center text-sm text-neutral">No unread notifications</p>
          ) : notifications.map((notification) => (
            <button type="button" key={notification.id} onClick={() => markRead(notification.id)} className="block w-full rounded-lg p-2 text-left hover:bg-surface-muted">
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
