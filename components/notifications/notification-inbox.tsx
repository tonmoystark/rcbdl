"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import type { NotificationItem, PaginatedResponse } from "@/lib/types/api";
import { formatDateTime } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { Pagination } from "@/components/ui/data-table";
import { queryKeys } from "@/lib/query-keys";

export function NotificationInbox() {
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();
  const inboxQuery = useQuery({
    queryKey: queryKeys.notifications.list(page, 20),
    queryFn: () =>
      apiFetch<PaginatedResponse<NotificationItem>>(
        `/api/notifications/my?page=${page}&limit=20`,
      ),
  });
  const notifications = inboxQuery.data?.data ?? [];
  const totalPages = inboxQuery.data?.meta.totalPages ?? 1;

  const markReadMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/notifications/${id}/read`, { method: "POST" }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all }),
  });

  return (
    <div className="space-y-4">
      {inboxQuery.isPending ? (
        <EmptyState title="Loading notifications" description="Fetching your library updates." />
      ) : inboxQuery.isError ? (
        <EmptyState title="Unable to load notifications" description="Please try again." />
      ) : notifications.length === 0 ? (
        <EmptyState title="No notifications" description="Library updates will appear here." />
      ) : notifications.map((notification) => (
        <Card key={notification.id} className={notification.readAt ? "opacity-75" : "border-primary"}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-semibold">{notification.title}</h2>
              <p className="mt-1 text-sm text-neutral">{notification.message}</p>
              <p className="mt-2 text-xs text-neutral">{formatDateTime(notification.createdAt)}</p>
            </div>
            {!notification.readAt && <button type="button" onClick={() => markReadMutation.mutate(notification.id)} disabled={markReadMutation.isPending} className="text-sm text-primary disabled:opacity-50">Mark read</button>}
          </div>
        </Card>
      ))}
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}
