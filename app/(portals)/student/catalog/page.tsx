"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types/api";
import { Card } from "@/components/ui/card";
import { Pagination } from "@/components/ui/data-table";
import { ErrorBanner, Skeleton } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

type Book = { id: string; title: string; author: string; category?: string; coverImage?: string; availableCopies: number; allowedYears: number[] };

export default function CatalogPage() {
  const router = useRouter();
  const params = useSearchParams();
  const search = params.get("search") ?? "";
  const page = Number(params.get("page") ?? "1");
  const query = new URLSearchParams(params);
  query.set("limit", "12");
  const catalogQuery = useQuery({
    queryKey: queryKeys.books.list(Object.fromEntries(query)),
    queryFn: () => apiFetch<PaginatedResponse<Book>>(`/api/books?${query}`),
  });
  const books = catalogQuery.data?.data ?? [];
  const totalPages = catalogQuery.data?.meta.totalPages ?? 1;

  function update(name: string, value: string) {
    const query = new URLSearchParams(params);
    if (value) query.set(name, value); else query.delete(name);
    query.delete("page");
    router.push(`/student/catalog?${query}`);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Book catalog</h1>
        <p className="text-sm text-neutral">Browse books available to your academic year.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <input aria-label="Search" value={search} onChange={(event) => update("search", event.target.value)} placeholder="Search title or author" className="rounded-lg border border-border bg-surface px-3 py-2" />
        <select aria-label="Availability" value={params.get("availability") ?? ""} onChange={(event) => update("availability", event.target.value)} className="rounded-lg border border-border bg-surface px-3 py-2">
          <option value="">Any availability</option><option value="available">Available</option><option value="unavailable">Unavailable</option>
        </select>
        <input aria-label="Category" value={params.get("category") ?? ""} onChange={(event) => update("category", event.target.value)} placeholder="Category" className="rounded-lg border border-border bg-surface px-3 py-2" />
      </div>
      {catalogQuery.isError && <ErrorBanner message="Books could not be loaded." />}
      {catalogQuery.isPending ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-64" />)}</div> :
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book) => (
            <Link key={book.id} href={`/student/catalog/${book.id}`}>
              <Card className="h-full transition hover:border-primary">
                <div className="relative mb-3 h-40 overflow-hidden rounded-lg bg-surface-muted">
                  {book.coverImage ? <Image src={book.coverImage} alt={book.title} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" /> : <div className="flex h-full items-center justify-center p-4 text-center text-lg font-semibold">{book.title}</div>}
                </div>
                <h2 className="font-semibold">{book.title}</h2><p className="text-sm text-neutral">{book.author}</p>
                <p className="mt-3 text-xs text-primary">{book.availableCopies} available</p>
              </Card>
            </Link>
          ))}
        </div>}
      <Pagination page={page} totalPages={totalPages} onPageChange={(next) => {
        const query = new URLSearchParams(params); query.set("page", String(next)); router.push(`/student/catalog?${query}`);
      }} />
    </div>
  );
}
