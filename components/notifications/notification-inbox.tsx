"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import type { NotificationItem, PaginatedResponse } from "@/lib/types/api";
import { formatDateTime } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { Pagination } from "@/components/ui/data-table";

export function NotificationInbox() {
  const [page, setPage] = useState(1);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    void apiFetch<PaginatedResponse<NotificationItem>>(
      `/api/notifications/my?page=${page}&limit=20`,
    ).then((response) => {
      setNotifications(response.data);
      setTotalPages(response.meta.totalPages);
    });
  }, [page]);

  async function markRead(id: string) {
    await apiFetch(`/api/notifications/${id}/read`, { method: "POST" });
    setNotifications((current) => current.map((item) => item.id === id ? { ...item, readAt: new Date().toISOString() } : item));
  }

  return (
    <div className="space-y-4">
      {notifications.length === 0 ? (
        <EmptyState title="No notifications" description="Library updates will appear here." />
      ) : notifications.map((notification) => (
        <Card key={notification.id} className={notification.readAt ? "opacity-75" : "border-primary"}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-semibold">{notification.title}</h2>
              <p className="mt-1 text-sm text-neutral">{notification.message}</p>
              <p className="mt-2 text-xs text-neutral">{formatDateTime(notification.createdAt)}</p>
            </div>
            {!notification.readAt && <button type="button" onClick={() => markRead(notification.id)} className="text-sm text-primary">Mark read</button>}
          </div>
        </Card>
      ))}
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}
