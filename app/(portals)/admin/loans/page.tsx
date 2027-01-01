"use client";

import { useEffect, useState } from "react";

import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types/api";
import { formatDate } from "@/lib/format";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable } from "@/components/ui/data-table";
import { ErrorBanner } from "@/components/ui/feedback";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

type Loan = { id: string; status: string; dueDate: string; student: { user: { name: string } }; book: { title: string }; copy: { accessionNo: string } };

export default function AdminLoansPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [active, setActive] = useState<Loan | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    void apiFetch<PaginatedResponse<Loan>>("/api/loans?limit=100")
      .then((response) => setLoans(response.data))
      .catch((reason: Error) => setError(reason.message));
  }, []);
  async function forceReturn() {
    if (!active) return;
    try {
      await apiFetch(`/api/loans/${active.id}/force-return`, { method: "POST" });
      setLoans((current) => current.filter((loan) => loan.id !== active.id));
      setActive(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Force return failed");
    }
  }
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Loans</h1>
      {error && <ErrorBanner message={error} />}
      <DataTable headers={["Student","Book","Copy","Due","Status","Actions"]}>
        {loans.map((loan) => <tr key={loan.id} className="border-b border-border last:border-0"><td className="px-4 py-3">{loan.student.user.name}</td><td className="px-4 py-3">{loan.book.title}</td><td className="px-4 py-3">{loan.copy.accessionNo}</td><td className="px-4 py-3">{formatDate(loan.dueDate)}</td><td className="px-4 py-3"><StatusBadge status={loan.status} /></td><td className="px-4 py-3">{["ACTIVE","OVERDUE"].includes(loan.status) && <button type="button" onClick={() => setActive(loan)} className="text-sm text-overdue">Force return</button>}</td></tr>)}
      </DataTable>
      <ConfirmDialog open={Boolean(active)} title="Force return loan" description="This closes the loan without a normal student return." confirmText="Force return" onConfirm={forceReturn} onClose={() => setActive(null)} />
    </div>
  );
}
