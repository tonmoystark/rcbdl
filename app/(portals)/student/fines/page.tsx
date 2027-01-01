"use client";

import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import { formatDate, formatCurrency } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable } from "@/components/ui/data-table";
import { ErrorBanner } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

type Fine = { id: string; amount: number; status: string; daysOverdue: number; createdAt: string; loan: { book: { title: string } } };

export default function StudentFinesPage() {
  const finesQuery = useQuery({
    queryKey: queryKeys.fines.all,
    queryFn: () => apiFetch<{ fines: Fine[]; totalUnpaid: number }>("/api/fines/my"),
  });
  const fines = finesQuery.data?.fines ?? [];
  const total = finesQuery.data?.totalUnpaid ?? 0;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">My fines</h1>
      {finesQuery.isError && <ErrorBanner message="Fines could not be loaded." />}
      <Card className="border-overdue bg-overdue-soft"><p className="text-sm">Total unpaid</p><p className="mt-1 text-3xl font-semibold text-overdue">{formatCurrency(total)}</p><p className="mt-2 text-sm">Please pay at the library desk. Staff will record the payment in the system.</p></Card>
      <DataTable headers={["Book", "Issued", "Days overdue", "Amount", "Status"]}>
        {fines.map((fine) => <tr key={fine.id} className="border-b border-border last:border-0"><td className="px-4 py-3">{fine.loan.book.title}</td><td className="px-4 py-3">{formatDate(fine.createdAt)}</td><td className="px-4 py-3">{fine.daysOverdue}</td><td className="px-4 py-3 tabular-nums">{formatCurrency(Number(fine.amount))}</td><td className="px-4 py-3"><StatusBadge status={fine.status} /></td></tr>)}
      </DataTable>
    </div>
  );
}
