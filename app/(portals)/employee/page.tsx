"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { formatDate } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { ErrorBanner, Skeleton } from "@/components/ui/feedback";

type Dashboard = {
  pendingRequests: number;
  overdueLoans: Array<{ id: string; dueDate: string; student: { user: { name: string } }; book: { title: string } }>;
  todayReturns: number;
};

export default function EmployeeOverview() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch<Dashboard>("/api/admin/dashboard/employee")
      .then((response) => active && setData(response))
      .catch((reason: Error) => active && setError(reason.message));
    return () => { active = false; };
  }, []);

  if (error) return <ErrorBanner message={error} />;
  if (!data) return <Skeleton className="h-64" />;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Employee desk</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-sm text-neutral">Pending requests</p><p className="mt-2 text-3xl font-semibold">{data.pendingRequests}</p></Card>
        <Card><p className="text-sm text-neutral">Overdue loans</p><p className="mt-2 text-3xl font-semibold">{data.overdueLoans.length}</p></Card>
        <Card><p className="text-sm text-neutral">Today&apos;s returns</p><p className="mt-2 text-3xl font-semibold">{data.todayReturns}</p></Card>
      </div>
      <Card>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Overdue loans</h2><Link href="/employee/loans?overdue=true" className="text-sm text-primary">Open loans desk</Link></div>
        <div className="divide-y divide-border">
          {data.overdueLoans.length === 0 ? <p className="py-6 text-center text-sm text-neutral">No overdue loans.</p> : data.overdueLoans.map((loan) => (
            <div key={loan.id} className="flex items-center justify-between gap-4 py-3">
              <div><p className="font-medium">{loan.book.title}</p><p className="text-sm text-neutral">{loan.student.user.name} · Due {formatDate(loan.dueDate)}</p></div>
              <Link href={`/employee/loans?loan=${loan.id}`} className="text-sm text-primary">Manage</Link>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
