"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

import { apiFetch } from "@/lib/api-client";
import { Card } from "@/components/ui/card";
import { ErrorBanner, Skeleton } from "@/components/ui/feedback";

const links = [
  ["Books", "/admin/books"],
  ["Students", "/admin/students"],
  ["Employees", "/admin/employees"],
  ["Requests", "/admin/requests"],
  ["Loans", "/admin/loans"],
  ["Fines", "/admin/fines"],
  ["Settings", "/admin/settings"],
  ["Promotions", "/admin/promotions"],
  ["Graduated purge", "/admin/graduated"],
  ["Announcements", "/admin/announcements"],
  ["Audit logs", "/admin/audit"],
];

export default function AdminOverview() {
  const [summary, setSummary] = useState<Record<string, number> | null>(null);
  const [yearWise, setYearWise] = useState<Array<{ year: number; count: number }>>([]);
  const [categoryWise, setCategoryWise] = useState<Array<{ category: string; count: number }>>([]);
  const [topBooks, setTopBooks] = useState<Array<{ title: string; borrowCount: number }>>([]);
  const [fines, setFines] = useState<Array<{ name: string; value: number }>>([]);
  const [overdue, setOverdue] = useState<Array<{ id: string; dueDate: string; student: { user: { name: string } }; book: { title: string } }>>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([
      apiFetch<Record<string, number>>("/api/admin/dashboard/summary"),
      apiFetch<Record<number, number>>("/api/admin/dashboard/year-wise"),
      apiFetch<Array<{ category: string; count: number }>>("/api/admin/dashboard/category-wise"),
      apiFetch<Array<{ title: string; borrowCount: number }>>("/api/admin/dashboard/top-books?limit=5"),
      apiFetch<{ collected: number; unpaid: number; waived: number }>("/api/admin/dashboard/fines"),
      apiFetch<Array<{ id: string; dueDate: string; student: { user: { name: string } }; book: { title: string } }>>("/api/admin/dashboard/overdue-list"),
    ]).then(([summaryResult, yearResult, categoryResult, bookResult, fineResult, overdueResult]) => {
      setSummary(summaryResult);
      setYearWise(Object.entries(yearResult).map(([year, count]) => ({ year: Number(year), count })));
      setCategoryWise(categoryResult);
      setTopBooks(bookResult);
      setFines([
        { name: "Collected", value: fineResult.collected },
        { name: "Unpaid", value: fineResult.unpaid },
        { name: "Waived", value: fineResult.waived },
      ]);
      setOverdue(overdueResult);
    }).catch((reason: Error) => setError(reason.message));
  }, []);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Administration</h1>
      {error && <ErrorBanner message={error} />}
      {!summary && !error && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 7 }, (_, index) => <Skeleton key={index} className="h-24" />)}</div>}
      {summary && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Object.entries(summary).map(([label, value]) => <Card key={label}><p className="text-sm text-neutral">{label.replaceAll(/([A-Z])/g, " $1")}</p><p className="mt-2 text-2xl font-semibold">{value}</p></Card>)}</div>}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-semibold">Loans by academic year</h2>
          {yearWise.length === 0 ? <p className="py-10 text-center text-sm text-neutral">No loan data.</p> : <div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={yearWise}><XAxis dataKey="year" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#0f5132" /></BarChart></ResponsiveContainer></div>}
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">Loans by category</h2>
          {categoryWise.length === 0 ? <p className="py-10 text-center text-sm text-neutral">No category data.</p> : <div className="h-72"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryWise} dataKey="count" nameKey="category" outerRadius={90} label>{categoryWise.map((item, index) => <Cell key={item.category} fill={["#0f5132","#b45309","#4338ca","#475569","#b42318"][index % 5]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>}
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">Top books</h2>
          {topBooks.length === 0 ? <p className="py-10 text-center text-sm text-neutral">No borrowing data.</p> : <div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={topBooks} layout="vertical"><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="title" width={120} /><Tooltip /><Bar dataKey="borrowCount" fill="#4338ca" /></BarChart></ResponsiveContainer></div>}
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">Fine breakdown</h2>
          {fines.every((item) => item.value === 0) ? <p className="py-10 text-center text-sm text-neutral">No fine data.</p> : <div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={fines}><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#b42318" /></BarChart></ResponsiveContainer></div>}
        </Card>
      </div>
      <Card>
        <h2 className="mb-3 font-semibold">Top overdue loans</h2>
        {overdue.length === 0 ? <p className="py-6 text-center text-sm text-neutral">No overdue loans.</p> : <div className="space-y-2">{overdue.map((loan) => <div key={loan.id} className="flex justify-between gap-4 border-b border-border py-2 last:border-0"><span>{loan.student.user.name} · {loan.book.title}</span><span className="text-sm text-overdue">Due {new Date(loan.dueDate).toLocaleDateString("en-BD")}</span></div>)}</div>}
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {links.map(([label, href]) => <Link key={href} href={href}><Card className="transition hover:border-primary"><p className="font-semibold">{label}</p></Card></Link>)}
      </div>
    </div>
  );
}
