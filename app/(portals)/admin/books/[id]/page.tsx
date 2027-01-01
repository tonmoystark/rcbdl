"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ErrorBanner } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

type Copy = { id: string; accessionNo: string; status: string };
type Book = { title: string; author: string; isbn?: string; publisher?: string; edition?: string; category?: string; description?: string; allowedYears: number[]; copies: Copy[] };

export default function EditBookPage() {
  const { id } = useParams<{ id: string }>();
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const bookQuery = useQuery({
    queryKey: queryKeys.books.detail(id),
    queryFn: () => apiFetch<Book>(`/api/books/${id}`),
  });
  if (bookQuery.isPending) return <p>Loading...</p>;
  if (bookQuery.isError) return <ErrorBanner message="Book could not be loaded." />;
  return <EditBookEditor initialBook={bookQuery.data} id={id} error={error} setError={setError} queryClient={queryClient} />;
}

function EditBookEditor({ initialBook, id, error, setError, queryClient }: { initialBook: Book; id: string; error: string; setError: (error: string) => void; queryClient: ReturnType<typeof useQueryClient> }) {
  const [book, setBook] = useState(initialBook);
  const [accessionNo, setAccessionNo] = useState("");
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.books.detail(id) });
  const saveMutation = useMutation({
    mutationFn: () => apiFetch(`/api/books/${id}`, { method: "PATCH", body: JSON.stringify(book) }),
    onSuccess: invalidate,
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Save failed"),
  });
  const addCopyMutation = useMutation({
    mutationFn: () => apiFetch<Copy>(`/api/books/${id}/copies`, { method: "POST", body: JSON.stringify({ accessionNo }) }),
    onSuccess: (copy) => {
      setBook((current) => ({ ...current, copies: [...current.copies, copy] }));
      setAccessionNo("");
    },
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Copy creation failed"),
  });
  const removeCopyMutation = useMutation({
    mutationFn: (copyId: string) => apiFetch(`/api/books/${id}/copies/${copyId}`, { method: "DELETE" }),
    onSuccess: () => void invalidate(),
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Copy deletion failed"),
  });
  function save(event: FormEvent) {
    event.preventDefault();
    saveMutation.mutate();
  }
  return (
    <form onSubmit={save} className="max-w-3xl space-y-5">
      <h1 className="text-2xl font-semibold">Edit book</h1>
      {error && <ErrorBanner message={error} />}
      <div className="grid gap-4 sm:grid-cols-2"><Input id="title" label="Title" value={book.title} onChange={(event) => setBook({ ...book, title: event.target.value })} /><Input id="author" label="Author" value={book.author} onChange={(event) => setBook({ ...book, author: event.target.value })} /><Input id="isbn" label="ISBN" value={book.isbn ?? ""} onChange={(event) => setBook({ ...book, isbn: event.target.value })} /><Input id="publisher" label="Publisher" value={book.publisher ?? ""} onChange={(event) => setBook({ ...book, publisher: event.target.value })} /></div>
      <fieldset><legend className="text-sm font-medium">Allowed years</legend><div className="mt-2 flex gap-4">{[1,2,3,4].map((year) => <label key={year} className="flex gap-2"><input type="checkbox" checked={book.allowedYears.includes(year)} onChange={(event) => setBook({ ...book, allowedYears: event.target.checked ? [...book.allowedYears, year] : book.allowedYears.filter((item) => item !== year) })} />{year}</label>)}</div></fieldset>
      <Button type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? "Saving..." : "Save changes"}</Button>
      <section className="border-t border-border pt-5"><h2 className="font-semibold">Copies</h2><div className="my-3 flex gap-2"><Input id="accession" label="Accession number" value={accessionNo} onChange={(event) => setAccessionNo(event.target.value)} /><Button type="button" onClick={() => addCopyMutation.mutate()} disabled={addCopyMutation.isPending}>Add copy</Button></div><div className="space-y-2">{book.copies.map((copy) => <div key={copy.id} className="flex items-center justify-between rounded border border-border p-3"><span>{copy.accessionNo} · {copy.status}</span><Button type="button" variant="danger" disabled={["ISSUED","RESERVED"].includes(copy.status)} onClick={() => removeCopyMutation.mutate(copy.id)}>Delete</Button></div>)}</div></section>
    </form>
  );
}
