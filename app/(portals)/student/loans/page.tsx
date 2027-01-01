"use client";

import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import { formatDate, formatDueCountdown } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { ErrorBanner } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

type Loan = { id: string; status: string; dueDate: string; extensions: number; copy: { accessionNo: string }; book: { title: string; author: string }; fine?: { amount: number; status: string } | null };

export default function StudentLoansPage() {
  const loansQuery = useQuery({
    queryKey: queryKeys.loans.all,
    queryFn: () => apiFetch<Loan[]>("/api/loans/my"),
  });
  const loans = loansQuery.data ?? [];
  const current = loans.filter((loan) => ["ACTIVE", "OVERDUE"].includes(loan.status));
  const history = loans.filter((loan) => ["RETURNED", "LOST"].includes(loan.status));

  function section(title: string, items: Loan[]) {
    return <section><h2 className="mb-3 text-lg font-semibold">{title}</h2><div className="space-y-3">{items.length === 0 ? <Card className="text-sm text-neutral">No loans.</Card> : items.map((loan) => (
      <Card key={loan.id}><div className="flex items-start justify-between gap-4"><div><h3 className="font-semibold">{loan.book.title}</h3><p className="text-sm text-neutral">{loan.book.author} · Copy {loan.copy.accessionNo}</p><p className="mt-2 text-sm">Due {formatDate(loan.dueDate)} · {formatDueCountdown(loan.dueDate)}</p><p className="text-sm text-neutral">Extensions: {loan.extensions}</p>{loan.fine && <p className="mt-1 text-sm">Fine: ৳{Number(loan.fine.amount).toFixed(2)} ({loan.fine.status})</p>}</div><StatusBadge status={loan.status} /></div></Card>
    ))}</div></section>;
  }

  return <div className="space-y-6">{loansQuery.isError && <ErrorBanner message="Loans could not be loaded." />}<h1 className="text-2xl font-semibold">My loans</h1>{section("Current", current)}{section("History", history)}</div>;
}
