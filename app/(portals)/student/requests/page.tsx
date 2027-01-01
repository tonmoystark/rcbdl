"use client";

import { useEffect, useState } from "react";

import { apiFetch } from "@/lib/api-client";
import { formatDate } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ErrorBanner } from "@/components/ui/feedback";

type Request = { id: string; status: string; dueDate?: string; rejectionReason?: string; book: { title: string; author: string } };

export default function StudentRequestsPage() {
  const [requests, setRequests] = useState<Request[]>([]);
  const [tab, setTab] = useState("PENDING");
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void apiFetch<Request[]>("/api/requests/my").then(setRequests).catch((reason: Error) => setError(reason.message));
  }, []);

  async function cancel() {
    if (!cancelId) return;
    try {
      await apiFetch(`/api/requests/${cancelId}/cancel`, { method: "POST" });
      setRequests((current) => current.map((item) => item.id === cancelId ? { ...item, status: "CANCELLED" } : item));
      setCancelId(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Cancellation failed");
    }
  }

  const visible = requests.filter((request) => request.status === tab);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">My requests</h1>
      {error && <ErrorBanner message={error} />}
      <div className="flex gap-2 overflow-x-auto">
        {["PENDING", "APPROVED", "FULFILLED", "REJECTED", "CANCELLED", "EXPIRED"].map((status) => (
          <button type="button" key={status} onClick={() => setTab(status)} className={`rounded-full px-3 py-1 text-sm ${tab === status ? "bg-primary text-white" : "bg-surface-muted"}`}>{status}</button>
        ))}
      </div>
      <div className="space-y-3">
        {visible.length === 0 ? <Card className="text-center text-sm text-neutral">No {tab.toLowerCase()} requests.</Card> : visible.map((request) => (
          <Card key={request.id}>
            <div className="flex items-start justify-between gap-4">
              <div><h2 className="font-semibold">{request.book.title}</h2><p className="text-sm text-neutral">{request.book.author}</p>{request.dueDate && <p className="mt-2 text-sm">Due: {formatDate(request.dueDate)}</p>}<p className="mt-2 text-sm text-overdue">{request.rejectionReason}</p></div>
              <div className="flex flex-col items-end gap-2"><StatusBadge status={request.status} />{request.status === "PENDING" && <button type="button" onClick={() => setCancelId(request.id)} className="text-sm text-overdue">Cancel</button>}</div>
            </div>
          </Card>
        ))}
      </div>
      <ConfirmDialog open={Boolean(cancelId)} title="Cancel request" description="This pending borrow request will be cancelled." confirmText="Cancel request" onConfirm={cancel} onClose={() => setCancelId(null)} />
    </div>
  );
}
