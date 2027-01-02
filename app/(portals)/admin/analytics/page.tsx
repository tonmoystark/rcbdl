"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { apiFetch } from "@/lib/api-client";
import { Card } from "@/components/ui/card";
import { ErrorBanner, Skeleton } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

const COLORS = ["#0f5132", "#b45309", "#4338ca", "#475569", "#b42318"];

export default function AdminAnalyticsPage() {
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

  const summary = summaryQuery.data;
  const yearWise = summary
    ? Object.entries(yearQuery.data ?? {}).map(([year, count]) => ({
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
  const isLoading =
    summaryQuery.isPending ||
    yearQuery.isPending ||
    categoryQuery.isPending ||
    topBooksQuery.isPending ||
    finesQuery.isPending;
  const hasError = [
    summaryQuery,
    yearQuery,
    categoryQuery,
    topBooksQuery,
    finesQuery,
  ].some((query) => query.isError);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <p className="mt-1 text-sm text-neutral">
          Library activity and performance at a glance.
        </p>
      </div>

      {hasError && <ErrorBanner message="Analytics could not be loaded." />}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-24" />
          ))}
        </div>
      ) : (
        summary && (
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
        )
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
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="count"
                    name="Loans"
                    fill="#0f5132"
                    radius={[4, 4, 0, 0]}
                  />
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
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label
                  >
                    {categoryWise.map((item, index) => (
                      <Cell
                        key={item.category}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 font-semibold">Top borrowed books</h2>
          {topBooks.length === 0 ? (
            <p className="py-10 text-center text-sm text-neutral">
              No borrowing data.
            </p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topBooks} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="title"
                    width={120}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="borrowCount"
                    name="Borrows"
                    fill="#4338ca"
                    radius={[0, 4, 4, 0]}
                  />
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
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="value"
                    name="Amount"
                    fill="#b42318"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
