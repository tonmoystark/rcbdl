"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types/api";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable, Pagination } from "@/components/ui/data-table";
import { ErrorBanner } from "@/components/ui/feedback";

type Request = { id: string; status: string; student: { academicYear: number; session: string; user: { name: string } }; book: { id: string; title: string }; dueDate?: string };

export default function EmployeeRequestsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [requests, setRequests] = useState<Request[]>([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [active, setActive] = useState<Request | null>(null);
  const [mode, setMode] = useState<"approve" | "reject" | null>(null);
  const [dueDate, setDueDate] = useState("");
  const [copyId, setCopyId] = useState("");
  const [reason, setReason] = useState("");
  const [copies, setCopies] = useState<Array<{ id: string; accessionNo: string; status: string }>>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const query = new URLSearchParams(params);
    apiFetch<PaginatedResponse<Request>>(`/api/requests?${query}`)
      .then((response) => { setRequests(response.data); setMeta({ page: response.meta.page, totalPages: response.meta.totalPages }); })
      .catch((reason: Error) => setError(reason.message));
  }, [params]);

  async function openAction(request: Request, nextMode: "approve" | "reject") {
    setActive(request);
    setMode(nextMode);
    setError("");
    setReason("");
    if (nextMode === "approve") {
      const [settings, book] = await Promise.all([
        apiFetch<{ maxLoanDays: number }>("/api/settings"),
        apiFetch<{ copies: Array<{ id: string; accessionNo: string; status: string }> }>(`/api/books/${request.book.id}`),
      ]);
      const maximumDate = new Date();
      maximumDate.setUTCDate(maximumDate.getUTCDate() + settings.maxLoanDays);
      const maximum = maximumDate.toISOString().slice(0, 10);
      setDueDate(maximum);
      setCopies(book.copies.filter((copy) => copy.status === "AVAILABLE"));
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!active || !mode) return;
    setError("");
    try {
      await apiFetch(`/api/requests/${active.id}/${mode}`, {
        method: "POST",
        body: JSON.stringify(mode === "approve" ? { dueDate: new Date(dueDate).toISOString(), copyId: copyId || undefined } : { reason }),
      });
      setMode(null);
      setActive(null);
      setRequests((current) => current.filter((item) => item.id !== active.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Action failed");
    }
  }

  function filter(name: string, value: string) {
    const query = new URLSearchParams(params);
    if (value) query.set(name, value); else query.delete(name);
    query.delete("page");
    router.push(`/employee/requests?${query}`);
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Request queue</h1>
      {error && <ErrorBanner message={error} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <select aria-label="Status" value={params.get("status") ?? ""} onChange={(event) => filter("status", event.target.value)} className="rounded-lg border border-border bg-surface px-3 py-2"><option value="">All statuses</option>{["PENDING","APPROVED","FULFILLED","REJECTED","CANCELLED","EXPIRED"].map((status) => <option key={status}>{status}</option>)}</select>
        <input aria-label="Academic year" value={params.get("year") ?? ""} onChange={(event) => filter("year", event.target.value)} placeholder="Academic year" className="rounded-lg border border-border bg-surface px-3 py-2" />
        <input aria-label="Session" value={params.get("session") ?? ""} onChange={(event) => filter("session", event.target.value)} placeholder="Session" className="rounded-lg border border-border bg-surface px-3 py-2" />
      </div>
      <DataTable headers={["Student", "Book", "Year", "Status", "Actions"]}>
        {requests.map((request) => (
          <tr key={request.id} className="border-b border-border last:border-0">
            <td className="px-4 py-3">{request.student.user.name}</td><td className="px-4 py-3">{request.book.title}</td><td className="px-4 py-3">{request.student.academicYear}</td><td className="px-4 py-3"><StatusBadge status={request.status} /></td>
            <td className="px-4 py-3">{request.status === "PENDING" && <div className="flex gap-2"><button type="button" onClick={() => openAction(request, "approve")} className="text-sm text-primary">Approve</button><button type="button" onClick={() => openAction(request, "reject")} className="text-sm text-overdue">Reject</button></div>}</td>
          </tr>
        ))}
      </DataTable>
      <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={(page) => filter("page", String(page))} />
      <Modal open={Boolean(mode)} title={mode === "approve" ? "Approve request" : "Reject request"} onClose={() => setMode(null)}>
        <form onSubmit={submit} className="space-y-4">
          {mode === "approve" ? <>
            <label className="block text-sm">Due date<input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} required className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2" /></label>
            <label className="block text-sm">Copy<select value={copyId} onChange={(event) => setCopyId(event.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"><option value="">Assign automatically</option>{copies.map((copy) => <option key={copy.id} value={copy.id}>{copy.accessionNo}</option>)}</select></label>
          </> : <label className="block text-sm">Reason<textarea value={reason} onChange={(event) => setReason(event.target.value)} minLength={1} maxLength={300} required className="mt-1 min-h-24 w-full rounded-lg border border-border bg-surface p-3" /></label>}
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setMode(null)}>Cancel</Button><Button type="submit">{mode === "approve" ? "Approve" : "Reject"}</Button></div>
        </form>
      </Modal>
    </div>
  );
}
