"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types/api";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable, Pagination } from "@/components/ui/data-table";
import { ErrorBanner } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

type Loan = { id: string; status: string; dueDate: string; extensions: number; student: { user: { name: string } }; book: { title: string }; copy: { accessionNo: string } };
type Settings = { maxExtensions: number; extensionDays: number; finePerDay: number; gracePeriodDays: number };

export default function EmployeeLoansPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [active, setActive] = useState<Loan | null>(null);
  const [mode, setMode] = useState<"return" | "extend" | "lost" | null>(null);
  const [condition, setCondition] = useState("good");
  const [days, setDays] = useState("1");
  const [replacementCost, setReplacementCost] = useState("");
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const query = new URLSearchParams(params);
  const loansQuery = useQuery({
    queryKey: queryKeys.loans.list(Object.fromEntries(query)),
    queryFn: () => apiFetch<PaginatedResponse<Loan>>(`/api/loans?${query}`),
  });
  const settingsQuery = useQuery({
    queryKey: ["library", "settings"],
    queryFn: () => apiFetch<Settings>("/api/settings"),
  });
  const loans = loansQuery.data?.data ?? [];
  const meta = loansQuery.data?.meta ?? { page: 1, totalPages: 1 };
  const settings = settingsQuery.data ?? null;

  function filter(name: string, value: string) {
    const query = new URLSearchParams(params);
    if (value) query.set(name, value); else query.delete(name);
    query.delete("page");
    router.push(`/employee/loans?${query}`);
  }

  const actionMutation = useMutation({
    mutationFn: () => {
      if (!active || !mode) throw new Error("No loan action selected");
      const body = mode === "return" ? { condition } : mode === "extend" ? { days: Number(days) } : { replacementCost: replacementCost ? Number(replacementCost) : undefined };
      return apiFetch(`/api/loans/${active.id}/${mode === "lost" ? "mark-lost" : mode}`, { method: "POST", body: JSON.stringify(body) });
    },
    onSuccess: () => {
      setMode(null);
      setActive(null);
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.loans.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fines.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all }),
      ]);
    },
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Action failed"),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!active || !mode) return;
    setError("");
    actionMutation.mutate();
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Loans desk</h1>
      {(error || loansQuery.isError || settingsQuery.isError) && <ErrorBanner message={error || "Loans or policy settings could not be loaded."} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <select aria-label="Status" value={params.get("status") ?? ""} onChange={(event) => filter("status", event.target.value)} className="rounded-lg border border-border bg-surface px-3 py-2"><option value="">All statuses</option>{["ACTIVE","OVERDUE","RETURNED","LOST"].map((status) => <option key={status}>{status}</option>)}</select>
        <input aria-label="Student ID" value={params.get("studentId") ?? ""} onChange={(event) => filter("studentId", event.target.value)} placeholder="Student ID" className="rounded-lg border border-border bg-surface px-3 py-2" />
        <select aria-label="Overdue" value={params.get("overdue") ?? ""} onChange={(event) => filter("overdue", event.target.value)} className="rounded-lg border border-border bg-surface px-3 py-2"><option value="">All loans</option><option value="true">Overdue only</option></select>
      </div>
      <DataTable headers={["Student", "Book", "Copy", "Due", "Status", "Actions"]}>
        {loans.map((loan) => (
          <tr key={loan.id} className="border-b border-border last:border-0">
            <td className="px-4 py-3">{loan.student.user.name}</td><td className="px-4 py-3">{loan.book.title}</td><td className="px-4 py-3">{loan.copy.accessionNo}</td><td className="px-4 py-3">{formatDate(loan.dueDate)}</td><td className="px-4 py-3"><StatusBadge status={loan.status} /></td>
            <td className="px-4 py-3"><div className="flex gap-2">{["ACTIVE","OVERDUE"].includes(loan.status) && <><button type="button" onClick={() => { setActive(loan); setMode("return"); }} className="text-sm text-primary">Return</button><button type="button" onClick={() => { setActive(loan); setMode("extend"); }} className="text-sm text-primary">Extend</button><button type="button" onClick={() => { setActive(loan); setMode("lost"); }} className="text-sm text-overdue">Mark lost</button></>}</div></td>
          </tr>
        ))}
      </DataTable>
      <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={(page) => filter("page", String(page))} />
      <Modal open={Boolean(mode)} title={mode === "return" ? "Return loan" : mode === "extend" ? "Extend loan" : "Mark loan lost"} onClose={() => setMode(null)}>
        <form onSubmit={submit} className="space-y-4">
          {mode === "return" && <label className="block text-sm">Book condition<select value={condition} onChange={(event) => setCondition(event.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2">{["good","fair","poor","lost"].map((value) => <option key={value}>{value}</option>)}</select></label>}
          {mode === "extend" && <label className="block text-sm">Additional days<input type="number" min={1} max={settings?.extensionDays ?? 1} value={days} onChange={(event) => setDays(event.target.value)} required className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2" /><span className="text-xs text-neutral">Maximum {settings?.extensionDays ?? 0} days; {active?.extensions ?? 0}/{settings?.maxExtensions ?? 0} extensions used.</span></label>}
          {mode === "lost" && <label className="block text-sm">Replacement cost (optional)<input type="number" min={0} value={replacementCost} onChange={(event) => setReplacementCost(event.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2" /></label>}
          <div className="flex justify-end"><Button type="submit" disabled={actionMutation.isPending}>{actionMutation.isPending ? "Saving..." : "Confirm"}</Button></div>
        </form>
      </Modal>
    </div>
  );
}
