"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { ErrorBanner, Skeleton } from "@/components/ui/feedback";

type Book = { title: string; author: string; isbn?: string; publisher?: string; allowedYears: number[]; copies: Array<{ id: string; accessionNo: string; barcode?: string; status: string }> };

export default function EmployeeBookDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [book, setBook] = useState<Book | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    apiFetch<Book>(`/api/books/${id}`)
      .then((response) => active && setBook(response))
      .catch((reason: Error) => active && setError(reason.message));
    return () => { active = false; };
  }, [id]);
  if (error) return <ErrorBanner message={error} />;
  if (!book) return <Skeleton className="h-64" />;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">{book.title}</h1>
      <p className="text-neutral">{book.author}</p>
      <Card><dl className="grid gap-3 sm:grid-cols-3"><div><dt className="text-sm text-neutral">ISBN</dt><dd>{book.isbn ?? "—"}</dd></div><div><dt className="text-sm text-neutral">Publisher</dt><dd>{book.publisher ?? "—"}</dd></div><div><dt className="text-sm text-neutral">Allowed years</dt><dd>{book.allowedYears.join(", ")}</dd></div></dl></Card>
      <Card><h2 className="mb-3 font-semibold">Copies</h2><div className="space-y-2">{book.copies.map((copy) => <div key={copy.id} className="flex items-center justify-between border-b border-border py-2 last:border-0"><span>{copy.accessionNo}{copy.barcode ? ` · ${copy.barcode}` : ""}</span><StatusBadge status={copy.status} /></div>)}</div></Card>
    </div>
  );
}
