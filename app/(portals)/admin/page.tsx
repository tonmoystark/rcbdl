"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  Bell,
  BookMarked,
  BookOpen,
  ClipboardList,
  GraduationCap,
  Settings,
  Trash2,
  Users,
  BadgeDollarSign,
  FileClock,
  type LucideIcon,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import { apiFetch } from "@/lib/api-client";
import { Card } from "@/components/ui/card";
import { ErrorBanner, Skeleton } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

const links: Array<[string, string, LucideIcon]> = [
  ["Books", "/admin/books", BookOpen],
  ["Students", "/admin/students", GraduationCap],
  ["Employees", "/admin/employees", Users],
  ["Requests", "/admin/requests", ClipboardList],
  ["Loans", "/admin/loans", BookMarked],
  ["Fines", "/admin/fines", BadgeDollarSign],
  ["Settings", "/admin/settings", Settings],
  ["Promotions", "/admin/promotions", Users],
  ["Graduated purge", "/admin/graduated", Trash2],
  ["Announcements", "/admin/announcements", Bell],
  ["Audit logs", "/admin/audit", FileClock],
];

export default function AdminOverview() {
  const summaryQuery = useQuery({
    queryKey: [...queryKeys.analytics.all, "summary"],
    queryFn: () =>
      apiFetch<Record<string, number>>("/api/admin/dashboard/summary"),
  });
  const yearQuery = useQuery({
    queryKey: [...queryKeys.analytics.all, "year-wise"],
    queryFn: () =>
      apiFetch<Record<number, number>>("/api/admin/dashboard/year-wise"),
  });
  const categoryQuery = useQuery({
    queryKey: [...queryKeys.analytics.all, "category-wise"],
    queryFn: () =>
      apiFetch<Array<{ category: string; count: number }>>(
        "/api/admin/dashboard/category-wise",
      ),
  });
  const topBooksQuery = useQuery({
    queryKey: [...queryKeys.analytics.all, "top-books"],
    queryFn: () =>
      apiFetch<Array<{ title: string; borrowCount: number }>>(
        "/api/admin/dashboard/top-books?limit=5",
      ),
  });
  const finesQuery = useQuery({
    queryKey: [...queryKeys.analytics.all, "fines"],
    queryFn: () =>
      apiFetch<{ collected: number; unpaid: number; waived: number }>(
        "/api/admin/dashboard/fines",
      ),
  });
  const overdueQuery = useQuery({
    queryKey: [...queryKeys.analytics.all, "overdue"],
    queryFn: () =>
      apiFetch<
        Array<{
          id: string;
          dueDate: string;
          student: { user: { name: string } };
          book: { title: string };
        }>
      >("/api/admin/dashboard/overdue-list"),
  });
  const summary = summaryQuery.data;
  const yearWise = yearQuery.data
    ? Object.entries(yearQuery.data).map(([year, count]) => ({
        year: Number(year),
        count,
      }))
    : [];
  const categoryWise = categoryQuery.data ?? [];
  const topBooks = topBooksQuery.data ?? [];
  const fines = finesQuery.data
    ? [
        { name: "Collected", value: finesQuery.data.collected },
        { name: "Unpaid", value: finesQuery.data.unpaid },
        { name: "Waived", value: finesQuery.data.waived },
      ]
    : [];
  const overdue = overdueQuery.data ?? [];
  const error = [
    summaryQuery,
    yearQuery,
    categoryQuery,
    topBooksQuery,
    finesQuery,
    overdueQuery,
  ].some((query) => query.isError);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Administration</h1>
      {error && <ErrorBanner message="Analytics could not be loaded." />}
      {!summary && !error && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 7 }, (_, index) => (
            <Skeleton key={index} className="h-24" />
          ))}
        </div>
      )}
      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(summary).map(([label, value]) => (
            <Card key={label}>
              <p className="text-sm text-neutral">
                {label.replaceAll(/([A-Z])/g, " $1")}
              </p>
              <p className="mt-2 text-2xl font-semibold">{value}</p>
            </Card>
          ))}
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-semibold">Loans by academic year</h2>
          {yearWise.length === 0 ? (
            <p className="py-10 text-center text-sm text-neutral">
              No loan data.
            </p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={yearWise}>
                  <XAxis dataKey="year" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0f5132" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">Loans by category</h2>
          {categoryWise.length === 0 ? (
            <p className="py-10 text-center text-sm text-neutral">
              No category data.
            </p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryWise}
                    dataKey="count"
                    nameKey="category"
                    outerRadius={90}
                    label
                  >
                    {categoryWise.map((item, index) => (
                      <Cell
                        key={item.category}
                        fill={
                          [
                            "#0f5132",
                            "#b45309",
                            "#4338ca",
                            "#475569",
                            "#b42318",
                          ][index % 5]
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">Top books</h2>
          {topBooks.length === 0 ? (
            <p className="py-10 text-center text-sm text-neutral">
              No borrowing data.
            </p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topBooks} layout="vertical">
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="title" width={120} />
                  <Tooltip />
                  <Bar dataKey="borrowCount" fill="#4338ca" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">Fine breakdown</h2>
          {fines.every((item) => item.value === 0) ? (
            <p className="py-10 text-center text-sm text-neutral">
              No fine data.
            </p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fines}>
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#b42318" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
      <Card>
        <h2 className="mb-3 font-semibold">Top overdue loans</h2>
        {overdue.length === 0 ? (
          <p className="py-6 text-center text-sm text-neutral">
            No overdue loans.
          </p>
        ) : (
          <div className="space-y-2">
            {overdue.map((loan) => (
              <div
                key={loan.id}
                className="flex justify-between gap-4 border-b border-border py-2 last:border-0"
              >
                <span>
                  {loan.student.user.name} · {loan.book.title}
                </span>
                <span className="text-sm text-overdue">
                  Due {new Date(loan.dueDate).toLocaleDateString("en-BD")}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {links.map(([label, href, Icon]) => (
          <Link key={href} href={href}>
            <Card className="transition hover:border-primary">
              <div className="flex items-center gap-3">
                <Icon aria-hidden="true" size={18} className="text-primary" />
                <p className="font-semibold">{label}</p>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
