"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";

import { apiFetch, ClientApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Card } from "@/components/ui/card";
import { ErrorBanner, Skeleton } from "@/components/ui/feedback";

type Book = { id: string; title: string; author: string; isbn?: string; publisher?: string; edition?: string; description?: string; coverImage?: string; allowedYears: number[]; copies: Array<{ status: string }> };

export default function BookDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [book, setBook] = useState<Book | null>(null);
  const [pendingRequest, setPendingRequest] = useState(false);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<Book>(`/api/books/${id}`),
      apiFetch<Array<{ bookId: string; status: string }>>("/api/requests/my"),
    ]).then(([bookResult, requests]) => {
      if (!active) return;
      setBook(bookResult);
      setPendingRequest(requests.some((request) => request.bookId === id && request.status === "PENDING"));
    }).catch((reason: Error) => active && setError(reason.message));
    return () => { active = false; };
  }, [id]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await apiFetch("/api/requests", { method: "POST", body: JSON.stringify({ bookId: id, note: note || undefined }) });
      setOpen(false);
      setPendingRequest(true);
    } catch (reason) {
      setError(reason instanceof ClientApiError ? reason.message : "Request failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (error && !book) return <ErrorBanner message={error} />;
  if (!book) return <Skeleton className="h-96" />;

  return (
    <div className="space-y-5">
      <button type="button" onClick={() => router.back()} className="text-sm text-primary">← Back to catalog</button>
      <Card className="grid gap-6 md:grid-cols-[280px_1fr]">
        <div className="relative h-80 overflow-hidden rounded-xl bg-surface-muted">
          {book.coverImage ? <Image src={book.coverImage} alt={book.title} fill sizes="280px" className="object-cover" /> : <div className="flex h-full items-center justify-center p-6 text-center text-xl font-semibold">{book.title}</div>}
        </div>
        <div>
          <h1 className="text-3xl font-semibold">{book.title}</h1>
          <p className="mt-1 text-lg text-neutral">{book.author}</p>
          {book.description && <p className="mt-5 leading-7">{book.description}</p>}
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-neutral">Publisher</dt><dd>{book.publisher ?? "—"}</dd></div><div><dt className="text-neutral">Edition</dt><dd>{book.edition ?? "—"}</dd></div><div><dt className="text-neutral">ISBN</dt><dd>{book.isbn ?? "—"}</dd></div><div><dt className="text-neutral">Available copies</dt><dd>{book.copies.filter((copy) => copy.status === "AVAILABLE").length}</dd></div></dl>
          <Button className="mt-6" disabled={pendingRequest} onClick={() => setOpen(true)}>{pendingRequest ? "Request pending" : "Request to borrow"}</Button>
        </div>
      </Card>
      {error && <ErrorBanner message={error} />}
      <Modal open={open} title="Borrow request" onClose={() => setOpen(false)}>
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm">Note (optional)
            <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} className="mt-1 min-h-24 w-full rounded-lg border border-border bg-surface p-3" />
          </label>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={submitting}>{submitting ? "Submitting..." : "Submit request"}</Button></div>
        </form>
      </Modal>
    </div>
  );
}
