"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types/api";
import { formatCurrency } from "@/lib/format";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable } from "@/components/ui/data-table";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { ErrorBanner } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

type Fine = { id: string; amount: number; status: string; student: { user: { name: string } }; loan: { book: { title: string } } };

export default function AdminFinesPage() {
  const [active, setActive] = useState<Fine | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const finesQuery = useQuery({
    queryKey: queryKeys.fines.list({ limit: 100 }),
    queryFn: () => apiFetch<PaginatedResponse<Fine>>("/api/fines?limit=100"),
  });
  const fines = finesQuery.data?.data ?? [];
  const waiveMutation = useMutation({
    mutationFn: ({ id, waivedReason }: { id: string; waivedReason: string }) =>
      apiFetch(`/api/fines/${id}/waive`, { method: "POST", body: JSON.stringify({ waivedReason }) }),
    onSuccess: () => {
      setActive(null);
      setReason("");
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.fines.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all }),
      ]);
    },
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Waiver failed"),
  });
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Fines</h1>
      {(error || finesQuery.isError) && <ErrorBanner message={error || "Fines could not be loaded."} />}
      <DataTable headers={["Student","Book","Amount","Status","Actions"]}>
        {fines.map((fine) => <tr key={fine.id} className="border-b border-border last:border-0"><td className="px-4 py-3">{fine.student.user.name}</td><td className="px-4 py-3">{fine.loan.book.title}</td><td className="px-4 py-3">{formatCurrency(Number(fine.amount))}</td><td className="px-4 py-3"><StatusBadge status={fine.status} /></td><td className="px-4 py-3">{fine.status === "UNPAID" && <button type="button" onClick={() => setActive(fine)} className="text-sm text-overdue">Waive</button>}</td></tr>)}
      </DataTable>
      <Modal open={Boolean(active)} title="Waive fine" onClose={() => setActive(null)}><label className="block text-sm">Reason<textarea value={reason} onChange={(event) => setReason(event.target.value)} minLength={1} maxLength={300} required className="mt-1 min-h-24 w-full rounded-lg border border-border bg-surface p-3" /></label><div className="mt-4 flex justify-end"><Button disabled={!reason.trim() || waiveMutation.isPending} onClick={() => active && waiveMutation.mutate({ id: active.id, waivedReason: reason })}>{waiveMutation.isPending ? "Saving..." : "Waive fine"}</Button></div></Modal>
    </div>
  );
}
