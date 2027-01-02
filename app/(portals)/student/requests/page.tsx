"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import { formatDate } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ErrorBanner } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

type Request = {
  id: string;
  status: string;
  dueDate?: string;
  rejectionReason?: string;
  book: { title: string; author: string };
};

export default function StudentRequestsPage() {
  const [tab, setTab] = useState("PENDING");
  const [cancelId, setCancelId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const requestsQuery = useQuery({
    queryKey: queryKeys.requests.all,
    queryFn: () => apiFetch<Request[]>("/api/requests/my"),
  });
  const requests = requestsQuery.data ?? [];
  const cancelMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/requests/${id}/cancel`, { method: "POST" }),
    onSuccess: () => {
      setCancelId(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.requests.all });
    },
  });

  const visible = requests.filter((request) => request.status === tab);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">My requests</h1>
      {requestsQuery.isError && (
        <ErrorBanner message="Requests could not be loaded." />
      )}
      <div className="flex gap-2 overflow-x-auto">
        {[
          "PENDING",
          "APPROVED",
          "FULFILLED",
          "REJECTED",
          "CANCELLED",
          "EXPIRED",
        ].map((status) => (
          <button
            type="button"
            key={status}
            onClick={() => setTab(status)}
            className={`rounded-full px-3 py-1 text-sm ${tab === status ? "bg-primary text-white" : "bg-surface-muted"}`}
          >
            {status}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        {visible.length === 0 ? (
          <Card className="text-center text-sm text-neutral">
            No {tab.toLowerCase()} requests.
          </Card>
        ) : (
          visible.map((request) => (
            <Card key={request.id}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-semibold">{request.book.title}</h2>
                  <p className="text-sm text-neutral">{request.book.author}</p>
                  {request.dueDate && (
                    <p className="mt-2 text-sm">
                      Due: {formatDate(request.dueDate)}
                    </p>
                  )}
                  <p className="mt-2 text-sm text-overdue">
                    {request.rejectionReason}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <StatusBadge status={request.status} />
                  {request.status === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => setCancelId(request.id)}
                      className="text-sm text-overdue"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
      <ConfirmDialog
        open={Boolean(cancelId)}
        title="Cancel request"
        description="This pending borrow request will be cancelled."
        confirmText={
          cancelMutation.isPending ? "Cancelling..." : "Cancel request"
        }
        onConfirm={() => cancelId && cancelMutation.mutate(cancelId)}
        onClose={() => setCancelId(null)}
      />
    </div>
  );
}
