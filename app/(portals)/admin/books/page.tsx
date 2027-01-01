"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ErrorBanner } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

type Book = { id: string; title: string; author: string; category?: string; totalCopies: number; availableCopies: number };

export default function AdminBooksPage() {
  const [active, setActive] = useState<Book | null>(null);
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const booksQuery = useQuery({
    queryKey: queryKeys.books.list({ limit: 100 }),
    queryFn: () => apiFetch<PaginatedResponse<Book>>("/api/books?limit=100"),
  });
  const books = booksQuery.data?.data ?? [];
  const removeMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/books/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      setActive(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.books.all });
    },
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Delete failed"),
  });
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-semibold">Books</h1><Link href="/admin/books/new"><Button>Add book</Button></Link></div>
      {(error || booksQuery.isError) && <ErrorBanner message={error || "Books could not be loaded."} />}
      <div className="space-y-3">{books.map((book) => <Card key={book.id}><div className="flex items-center justify-between gap-4"><div><h2 className="font-semibold">{book.title}</h2><p className="text-sm text-neutral">{book.author} · {book.category ?? "Uncategorized"} · {book.availableCopies}/{book.totalCopies} available</p></div><div className="flex gap-3"><Link href={`/admin/books/${book.id}`} className="text-sm text-primary">Edit</Link><button type="button" onClick={() => setActive(book)} className="text-sm text-overdue">Delete</button></div></div></Card>)}</div>
      <ConfirmDialog open={Boolean(active)} title="Delete book" description="This permanently deletes the book and its copies unless active loans exist." confirmText="Delete" onConfirm={() => active && removeMutation.mutate(active.id)} onClose={() => setActive(null)} />
    </div>
  );
}
