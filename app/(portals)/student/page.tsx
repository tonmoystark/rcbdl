"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import { formatDueCountdown, formatDate } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { ErrorBanner, Skeleton } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

export default function StudentOverview() {
  const loansQuery = useQuery({
    queryKey: queryKeys.loans.all,
    queryFn: () => apiFetch<unknown[]>("/api/loans/my"),
  });
  const requestsQuery = useQuery({
    queryKey: queryKeys.requests.all,
    queryFn: () => apiFetch<unknown[]>("/api/requests/my"),
  });
  const finesQuery = useQuery({
    queryKey: queryKeys.fines.all,
    queryFn: () =>
      apiFetch<{ fines: unknown[]; totalUnpaid: number }>("/api/fines/my"),
  });
  const notificationsQuery = useQuery({
    queryKey: queryKeys.notifications.unread,
    queryFn: () =>
      apiFetch<{ data: unknown[] }>(
        "/api/notifications/my?unread=true&limit=5",
      ),
  });

  if (
    loansQuery.isError ||
    requestsQuery.isError ||
    finesQuery.isError ||
    notificationsQuery.isError
  ) {
    return <ErrorBanner message="Student overview could not be loaded." />;
  }
  if (
    loansQuery.isPending ||
    requestsQuery.isPending ||
    finesQuery.isPending ||
    notificationsQuery.isPending
  ) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
    );
  }

  const loans = loansQuery.data as Array<{
    id: string;
    status: string;
    dueDate: string;
    book: { title: string };
  }>;
  const requests = requestsQuery.data as Array<{ id: string; status: string }>;
  const alerts = loans.filter(
    (loan) => loan.status === "ACTIVE" || loan.status === "OVERDUE",
  );
  const notifications = notificationsQuery.data.data as Array<{
    id: string;
    title: string;
    message: string;
    createdAt: string;
  }>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Student overview</h1>
        <p className="text-sm text-neutral">
          Your library activity at a glance
        </p>
      </div>
      <Card className="border-primary bg-primary-soft">
        <strong>Borrowing eligibility</strong>
        <p className="mt-1 text-sm">
          View the catalog and submit borrow requests from the student portal.
        </p>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Active loans", alerts.length],
          [
            "Pending requests",
            requests.filter((item) => item.status === "PENDING").length,
          ],
          ["Unpaid fines", `৳${finesQuery.data.totalUnpaid.toFixed(2)}`],
          ["Unread notifications", notifications.length],
        ].map(([label, value]) => (
          <Card key={label}>
            <p className="text-sm text-neutral">{label}</p>
            <p className="mt-2 text-2xl font-semibold">{value}</p>
          </Card>
        ))}
      </div>
      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Due soon and overdue</h2>
          <div className="mt-3 space-y-3">
            {alerts.length === 0 ? (
              <p className="text-sm text-neutral">No current loans.</p>
            ) : (
              alerts.map((loan) => (
                <div
                  key={loan.id}
                  className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0"
                >
                  <div>
                    <p className="font-medium">{loan.book.title}</p>
                    <p className="text-xs text-neutral">
                      {formatDueCountdown(loan.dueDate)} · Due{" "}
                      {formatDate(loan.dueDate)}
                    </p>
                  </div>
                  <StatusBadge status={loan.status} />
                </div>
              ))
            )}
          </div>
        </Card>
        <Card>
          <h2 className="font-semibold">Recent notifications</h2>
          <div className="mt-3 space-y-3">
            {notifications.length === 0 ? (
              <p className="text-sm text-neutral">No unread notifications.</p>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className="border-b border-border pb-3 last:border-0"
                >
                  <p className="font-medium">{item.title}</p>
                  <p className="text-sm text-neutral">{item.message}</p>
                </div>
              ))
            )}
          </div>
          <Link
            href="/student/notifications"
            className="mt-4 inline-block text-sm text-primary"
          >
            View all notifications
          </Link>
        </Card>
      </section>
    </div>
  );
}
