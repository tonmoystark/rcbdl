"use client";

import { useEffect, useState } from "react";

import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types/api";
import { formatCurrency } from "@/lib/format";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable } from "@/components/ui/data-table";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { ErrorBanner } from "@/components/ui/feedback";

type Fine = { id: string; amount: number; status: string; student: { user: { name: string } }; loan: { book: { title: string } } };

export default function AdminFinesPage() {
  const [fines, setFines] = useState<Fine[]>([]);
  const [active, setActive] = useState<Fine | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    void apiFetch<PaginatedResponse<Fine>>("/api/fines?limit=100").then((response) => setFines(response.data)).catch((reason: Error) => setError(reason.message));
  }, []);
  async function waive() {
    if (!active) return;
    try {
      await apiFetch(`/api/fines/${active.id}/waive`, { method: "POST", body: JSON.stringify({ waivedReason: reason }) });
      setFines((current) => current.map((fine) => fine.id === active.id ? { ...fine, status: "WAIVED" } : fine));
      setActive(null); setReason("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Waiver failed");
    }
  }
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Fines</h1>
      {error && <ErrorBanner message={error} />}
      <DataTable headers={["Student","Book","Amount","Status","Actions"]}>
        {fines.map((fine) => <tr key={fine.id} className="border-b border-border last:border-0"><td className="px-4 py-3">{fine.student.user.name}</td><td className="px-4 py-3">{fine.loan.book.title}</td><td className="px-4 py-3">{formatCurrency(Number(fine.amount))}</td><td className="px-4 py-3"><StatusBadge status={fine.status} /></td><td className="px-4 py-3">{fine.status === "UNPAID" && <button type="button" onClick={() => setActive(fine)} className="text-sm text-overdue">Waive</button>}</td></tr>)}
      </DataTable>
      <Modal open={Boolean(active)} title="Waive fine" onClose={() => setActive(null)}><label className="block text-sm">Reason<textarea value={reason} onChange={(event) => setReason(event.target.value)} minLength={1} maxLength={300} required className="mt-1 min-h-24 w-full rounded-lg border border-border bg-surface p-3" /></label><div className="mt-4 flex justify-end"><Button disabled={!reason.trim()} onClick={waive}>Waive fine</Button></div></Modal>
    </div>
  );
}
