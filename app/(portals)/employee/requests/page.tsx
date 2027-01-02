"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, X } from "lucide-react";

import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types/api";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable, Pagination } from "@/components/ui/data-table";
import { ErrorBanner } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

type Request = {
  id: string;
  status: string;
  student: { academicYear: number; session: string; user: { name: string } };
  book: { id: string; title: string };
  dueDate?: string;
};

export default function EmployeeRequestsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [active, setActive] = useState<Request | null>(null);
  const [mode, setMode] = useState<"approve" | "reject" | null>(null);
  const [dueDate, setDueDate] = useState("");
  const [copyId, setCopyId] = useState("");
  const [reason, setReason] = useState("");
  const [copies, setCopies] = useState<
    Array<{ id: string; accessionNo: string; status: string }>
  >([]);
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const query = new URLSearchParams(params);
  const requestsQuery = useQuery({
    queryKey: queryKeys.requests.list(Object.fromEntries(query)),
    queryFn: () =>
      apiFetch<PaginatedResponse<Request>>(`/api/requests?${query}`),
  });
  const requests = requestsQuery.data?.data ?? [];
  const meta = requestsQuery.data?.meta ?? { page: 1, totalPages: 1 };

  async function openAction(request: Request, nextMode: "approve" | "reject") {
    setActive(request);
    setMode(nextMode);
    setError("");
    setReason("");
    if (nextMode === "approve") {
      const [settings, book] = await Promise.all([
        apiFetch<{ maxLoanDays: number }>("/api/settings"),
        apiFetch<{
          copies: Array<{ id: string; accessionNo: string; status: string }>;
        }>(`/api/books/${request.book.id}`),
      ]);
      const maximumDate = new Date();
      maximumDate.setUTCDate(maximumDate.getUTCDate() + settings.maxLoanDays);
      const maximum = maximumDate.toISOString().slice(0, 10);
      setDueDate(maximum);
      setCopies(book.copies.filter((copy) => copy.status === "AVAILABLE"));
    }
  }

  const actionMutation = useMutation({
    mutationFn: ({
      requestId,
      action,
    }: {
      requestId: string;
      action: "approve" | "reject";
    }) =>
      apiFetch(`/api/requests/${requestId}/${action}`, {
        method: "POST",
        body: JSON.stringify(
          action === "approve"
            ? {
                dueDate: new Date(dueDate).toISOString(),
                copyId: copyId || undefined,
              }
            : { reason },
        ),
      }),
    onSuccess: () => {
      setMode(null);
      setActive(null);
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.requests.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.loans.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all }),
      ]);
    },
    onError: (reason) =>
      setError(reason instanceof Error ? reason.message : "Action failed"),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!active || !mode) return;
    setError("");
    actionMutation.mutate({ requestId: active.id, action: mode });
  }

  function filter(name: string, value: string) {
    const query = new URLSearchParams(params);
    if (value) query.set(name, value);
    else query.delete(name);
    query.delete("page");
    router.push(`/employee/requests?${query}`);
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Request queue</h1>
      {(error || requestsQuery.isError) && (
        <ErrorBanner message={error || "Requests could not be loaded."} />
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <select
          aria-label="Status"
          value={params.get("status") ?? ""}
          onChange={(event) => filter("status", event.target.value)}
          className="rounded-lg border border-border bg-surface px-3 py-2"
        >
          <option value="">All statuses</option>
          {[
            "PENDING",
            "APPROVED",
            "FULFILLED",
            "REJECTED",
            "CANCELLED",
            "EXPIRED",
          ].map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
        <input
          aria-label="Academic year"
          value={params.get("year") ?? ""}
          onChange={(event) => filter("year", event.target.value)}
          placeholder="Academic year"
          className="rounded-lg border border-border bg-surface px-3 py-2"
        />
        <input
          aria-label="Session"
          value={params.get("session") ?? ""}
          onChange={(event) => filter("session", event.target.value)}
          placeholder="Session"
          className="rounded-lg border border-border bg-surface px-3 py-2"
        />
      </div>
      <DataTable headers={["Student", "Book", "Year", "Status", "Actions"]}>
        {requests.map((request) => (
          <tr key={request.id} className="border-b border-border last:border-0">
            <td className="px-4 py-3">{request.student.user.name}</td>
            <td className="px-4 py-3">{request.book.title}</td>
            <td className="px-4 py-3">{request.student.academicYear}</td>
            <td className="px-4 py-3">
              <StatusBadge status={request.status} />
            </td>
            <td className="px-4 py-3">
              {request.status === "PENDING" && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openAction(request, "approve")}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-primary bg-primary px-3 py-2 text-sm font-medium text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  >
                    <Check aria-hidden="true" size={16} />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => openAction(request, "reject")}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-overdue bg-overdue px-3 py-2 text-sm font-medium text-white transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-overdue focus-visible:ring-offset-2"
                  >
                    <X aria-hidden="true" size={16} />
                    Reject
                  </button>
                </div>
              )}
            </td>
          </tr>
        ))}
      </DataTable>
      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        onPageChange={(page) => filter("page", String(page))}
      />
      <Modal
        open={Boolean(mode)}
        title={mode === "approve" ? "Approve request" : "Reject request"}
        onClose={() => setMode(null)}
      >
        <form onSubmit={submit} className="space-y-4">
          {mode === "approve" ? (
            <>
              <label className="block text-sm">
                Due date
                <input
                  type="date"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                  required
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"
                />
              </label>
              <label className="block text-sm">
                Copy
                <select
                  value={copyId}
                  onChange={(event) => setCopyId(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"
                >
                  <option value="">Assign automatically</option>
                  {copies.map((copy) => (
                    <option key={copy.id} value={copy.id}>
                      {copy.accessionNo}
                    </option>
                  ))}
                </select>
              </label>
            </>
          ) : (
            <label className="block text-sm">
              Reason
              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                minLength={1}
                maxLength={300}
                required
                className="mt-1 min-h-24 w-full rounded-lg border border-border bg-surface p-3"
              />
            </label>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setMode(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant={mode === "reject" ? "danger" : "primary"}
              disabled={actionMutation.isPending}
            >
              {actionMutation.isPending
                ? "Saving..."
                : mode === "approve"
                  ? "Approve"
                  : "Reject"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
