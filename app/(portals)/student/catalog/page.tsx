"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types/api";
import { Card } from "@/components/ui/card";
import { Pagination } from "@/components/ui/data-table";
import { ErrorBanner, Skeleton } from "@/components/ui/feedback";

type Book = { id: string; title: string; author: string; category?: string; coverImage?: string; availableCopies: number; allowedYears: number[] };

export default function CatalogPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [books, setBooks] = useState<Book[]>([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const search = params.get("search") ?? "";
  const page = Number(params.get("page") ?? "1");

  useEffect(() => {
    const query = new URLSearchParams(params);
    query.set("limit", "12");
    apiFetch<PaginatedResponse<Book>>(`/api/books?${query}`)
      .then((response) => { setBooks(response.data); setMeta({ page: response.meta.page, totalPages: response.meta.totalPages }); })
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setLoading(false));
  }, [params]);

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
      {error && <ErrorBanner message={error} />}
      {loading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-64" />)}</div> :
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
      <Pagination page={page} totalPages={meta.totalPages} onPageChange={(next) => {
        const query = new URLSearchParams(params); query.set("page", String(next)); router.push(`/student/catalog?${query}`);
      }} />
    </div>
  );
}
