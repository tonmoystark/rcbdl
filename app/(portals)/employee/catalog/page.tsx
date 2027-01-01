"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types/api";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { queryKeys } from "@/lib/query-keys";

type Book = { id: string; title: string; author: string; copies: Array<{ accessionNo: string; status: string }> };

export default function EmployeeCatalogPage() {
  const catalogQuery = useQuery({
    queryKey: queryKeys.books.list({ limit: 100 }),
    queryFn: () => apiFetch<PaginatedResponse<Book>>("/api/books?limit=100"),
  });
  const books = catalogQuery.data?.data ?? [];
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Catalog</h1>
      <div className="grid gap-4 md:grid-cols-2">{books.map((book) => <Card key={book.id}><h2 className="font-semibold">{book.title}</h2><p className="text-sm text-neutral">{book.author}</p><div className="mt-3 space-y-2">{book.copies.map((copy) => <div key={copy.accessionNo} className="flex items-center justify-between text-sm"><span>{copy.accessionNo}</span><StatusBadge status={copy.status} /></div>)}</div><Link href={`/employee/catalog/${book.id}`} className="mt-3 inline-block text-sm text-primary">View details</Link></Card>)}</div>
    </div>
  );
}
