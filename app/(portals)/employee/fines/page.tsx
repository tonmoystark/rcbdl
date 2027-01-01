"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types/api";
import { formatCurrency } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable, Pagination } from "@/components/ui/data-table";
import { ErrorBanner } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

type Fine = { id: string; amount: number; status: string; student: { user: { name: string } }; loan: { book: { title: string } } };

export default function EmployeeFinesPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [active, setActive] = useState<Fine | null>(null);
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const query = new URLSearchParams(params);
  const finesQuery = useQuery({
    queryKey: queryKeys.fines.list(Object.fromEntries(query)),
    queryFn: () => apiFetch<PaginatedResponse<Fine>>(`/api/fines?${query}`),
  });
  const fines = finesQuery.data?.data ?? [];
  const meta = finesQuery.data?.meta ?? { page: 1, totalPages: 1 };
  const payMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/fines/${id}/pay`, { method: "POST" }),
    onSuccess: () => {
      setActive(null);
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.fines.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all }),
      ]);
    },
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Payment failed"),
  });

  function filter(name: string, value: string) {
    const query = new URLSearchParams(params);
    if (value) query.set(name, value); else query.delete(name);
    router.push(`/employee/fines?${query}`);
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Fines desk</h1>
      {(error || finesQuery.isError) && <ErrorBanner message={error || "Fines could not be loaded."} />}
      <div className="flex gap-3"><select aria-label="Status" value={params.get("status") ?? ""} onChange={(event) => filter("status", event.target.value)} className="rounded-lg border border-border bg-surface px-3 py-2"><option value="">All statuses</option><option>UNPAID</option><option>PAID</option><option>WAIVED</option></select><input aria-label="Student ID" value={params.get("studentId") ?? ""} onChange={(event) => filter("studentId", event.target.value)} placeholder="Student ID" className="rounded-lg border border-border bg-surface px-3 py-2" /></div>
      <DataTable headers={["Student", "Book", "Amount", "Status", "Actions"]}>
        {fines.map((fine) => <tr key={fine.id} className="border-b border-border last:border-0"><td className="px-4 py-3">{fine.student.user.name}</td><td className="px-4 py-3">{fine.loan.book.title}</td><td className="px-4 py-3 tabular-nums">{formatCurrency(Number(fine.amount))}</td><td className="px-4 py-3"><StatusBadge status={fine.status} /></td><td className="px-4 py-3">{fine.status === "UNPAID" && <button type="button" onClick={() => setActive(fine)} className="text-sm text-primary">Record payment</button>}</td></tr>)}
      </DataTable>
      <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={(page) => filter("page", String(page))} />
      <Modal open={Boolean(active)} title="Record desk payment" onClose={() => setActive(null)}><p className="mb-5 text-sm text-neutral">Confirm that payment was received at the library desk.</p><div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setActive(null)}>Cancel</Button><Button onClick={() => active && payMutation.mutate(active.id)} disabled={payMutation.isPending}>{payMutation.isPending ? "Saving..." : "Confirm payment"}</Button></div></Modal>
    </div>
  );
}
