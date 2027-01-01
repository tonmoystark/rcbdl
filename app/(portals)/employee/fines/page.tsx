"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types/api";
import { formatCurrency } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable, Pagination } from "@/components/ui/data-table";
import { ErrorBanner } from "@/components/ui/feedback";

type Fine = { id: string; amount: number; status: string; student: { user: { name: string } }; loan: { book: { title: string } } };

export default function EmployeeFinesPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [fines, setFines] = useState<Fine[]>([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [active, setActive] = useState<Fine | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<PaginatedResponse<Fine>>(`/api/fines?${new URLSearchParams(params)}`)
      .then((response) => { setFines(response.data); setMeta({ page: response.meta.page, totalPages: response.meta.totalPages }); })
      .catch((reason: Error) => setError(reason.message));
  }, [params]);

  async function pay() {
    if (!active) return;
    try {
      await apiFetch(`/api/fines/${active.id}/pay`, { method: "POST" });
      setFines((current) => current.map((fine) => fine.id === active.id ? { ...fine, status: "PAID" } : fine));
      setActive(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Payment failed");
    }
  }

  function filter(name: string, value: string) {
    const query = new URLSearchParams(params);
    if (value) query.set(name, value); else query.delete(name);
    router.push(`/employee/fines?${query}`);
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Fines desk</h1>
      {error && <ErrorBanner message={error} />}
      <div className="flex gap-3"><select aria-label="Status" value={params.get("status") ?? ""} onChange={(event) => filter("status", event.target.value)} className="rounded-lg border border-border bg-surface px-3 py-2"><option value="">All statuses</option><option>UNPAID</option><option>PAID</option><option>WAIVED</option></select><input aria-label="Student ID" value={params.get("studentId") ?? ""} onChange={(event) => filter("studentId", event.target.value)} placeholder="Student ID" className="rounded-lg border border-border bg-surface px-3 py-2" /></div>
      <DataTable headers={["Student", "Book", "Amount", "Status", "Actions"]}>
        {fines.map((fine) => <tr key={fine.id} className="border-b border-border last:border-0"><td className="px-4 py-3">{fine.student.user.name}</td><td className="px-4 py-3">{fine.loan.book.title}</td><td className="px-4 py-3 tabular-nums">{formatCurrency(Number(fine.amount))}</td><td className="px-4 py-3"><StatusBadge status={fine.status} /></td><td className="px-4 py-3">{fine.status === "UNPAID" && <button type="button" onClick={() => setActive(fine)} className="text-sm text-primary">Record payment</button>}</td></tr>)}
      </DataTable>
      <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={(page) => filter("page", String(page))} />
      <Modal open={Boolean(active)} title="Record desk payment" onClose={() => setActive(null)}><p className="mb-5 text-sm text-neutral">Confirm that payment was received at the library desk.</p><div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setActive(null)}>Cancel</Button><Button onClick={pay}>Confirm payment</Button></div></Modal>
    </div>
  );
}
