"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ErrorBanner } from "@/components/ui/feedback";

type Copy = { id: string; accessionNo: string; status: string };
type Book = { title: string; author: string; isbn?: string; publisher?: string; edition?: string; category?: string; description?: string; allowedYears: number[]; copies: Copy[] };

export default function EditBookPage() {
  const { id } = useParams<{ id: string }>();
  const [book, setBook] = useState<Book | null>(null);
  const [accessionNo, setAccessionNo] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    void apiFetch<Book>(`/api/books/${id}`).then(setBook).catch((reason: Error) => setError(reason.message));
  }, [id]);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!book) return;
    try {
      await apiFetch(`/api/books/${id}`, { method: "PATCH", body: JSON.stringify(book) });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Save failed");
    }
  }
  async function addCopy() {
    try {
      const copy = await apiFetch<Copy>(`/api/books/${id}/copies`, { method: "POST", body: JSON.stringify({ accessionNo }) });
      setBook((current) => current ? { ...current, copies: [...current.copies, copy] } : current); setAccessionNo("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Copy creation failed");
    }
  }
  async function removeCopy(copyId: string) {
    try {
      await apiFetch(`/api/books/${id}/copies/${copyId}`, { method: "DELETE" });
      setBook((current) => current ? { ...current, copies: current.copies.filter((copy) => copy.id !== copyId) } : current);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Copy deletion failed");
    }
  }
  if (!book) return <p>Loading...</p>;
  return (
    <form onSubmit={save} className="max-w-3xl space-y-5">
      <h1 className="text-2xl font-semibold">Edit book</h1>
      {error && <ErrorBanner message={error} />}
      <div className="grid gap-4 sm:grid-cols-2"><Input id="title" label="Title" value={book.title} onChange={(event) => setBook({ ...book, title: event.target.value })} /><Input id="author" label="Author" value={book.author} onChange={(event) => setBook({ ...book, author: event.target.value })} /><Input id="isbn" label="ISBN" value={book.isbn ?? ""} onChange={(event) => setBook({ ...book, isbn: event.target.value })} /><Input id="publisher" label="Publisher" value={book.publisher ?? ""} onChange={(event) => setBook({ ...book, publisher: event.target.value })} /></div>
      <fieldset><legend className="text-sm font-medium">Allowed years</legend><div className="mt-2 flex gap-4">{[1,2,3,4].map((year) => <label key={year} className="flex gap-2"><input type="checkbox" checked={book.allowedYears.includes(year)} onChange={(event) => setBook({ ...book, allowedYears: event.target.checked ? [...book.allowedYears, year] : book.allowedYears.filter((item) => item !== year) })} />{year}</label>)}</div></fieldset>
      <Button type="submit">Save changes</Button>
      <section className="border-t border-border pt-5"><h2 className="font-semibold">Copies</h2><div className="my-3 flex gap-2"><Input id="accession" label="Accession number" value={accessionNo} onChange={(event) => setAccessionNo(event.target.value)} /><Button type="button" onClick={addCopy}>Add copy</Button></div><div className="space-y-2">{book.copies.map((copy) => <div key={copy.id} className="flex items-center justify-between rounded border border-border p-3"><span>{copy.accessionNo} · {copy.status}</span><Button type="button" variant="danger" disabled={["ISSUED","RESERVED"].includes(copy.status)} onClick={() => removeCopy(copy.id)}>Delete</Button></div>)}</div></section>
    </form>
  );
}
