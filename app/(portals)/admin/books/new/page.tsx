"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ErrorBanner } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

export default function NewBookPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [isbn, setIsbn] = useState("");
  const [publisher, setPublisher] = useState("");
  const [edition, setEdition] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [years, setYears] = useState<number[]>([1]);
  const [copies, setCopies] = useState([""]);
  const [cover, setCover] = useState("");
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const uploadMutation = useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return apiFetch<{ url: string }>("/api/upload/cover", { method: "POST", body: form });
    },
    onSuccess: (response) => setCover(response.url),
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Upload failed"),
  });
  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch("/api/books", {
        method: "POST",
        body: JSON.stringify({ title, author, isbn: isbn || undefined, publisher: publisher || undefined, edition: edition || undefined, category: category || undefined, description: description || undefined, coverImage: cover || undefined, allowedYears: years, copies: copies.filter(Boolean).map((accessionNo) => ({ accessionNo })) }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.books.all });
      router.push("/admin/books");
    },
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Book creation failed"),
  });

  async function upload(file?: File) {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) return setError("Cover must be an image smaller than 2MB.");
    uploadMutation.mutate(file);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    createMutation.mutate();
  }

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold">Add book</h1>
      {error && <ErrorBanner message={error} />}
      <div className="grid gap-4 sm:grid-cols-2"><Input id="title" label="Title" value={title} onChange={(event) => setTitle(event.target.value)} required /><Input id="author" label="Author" value={author} onChange={(event) => setAuthor(event.target.value)} required /><Input id="isbn" label="ISBN" value={isbn} onChange={(event) => setIsbn(event.target.value)} /><Input id="publisher" label="Publisher" value={publisher} onChange={(event) => setPublisher(event.target.value)} /><Input id="edition" label="Edition" value={edition} onChange={(event) => setEdition(event.target.value)} /><Input id="category" label="Category" value={category} onChange={(event) => setCategory(event.target.value)} /></div>
      <label className="block text-sm">Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1 min-h-24 w-full rounded-lg border border-border bg-surface p-3" /></label>
      <fieldset><legend className="text-sm font-medium">Allowed academic years</legend><div className="mt-2 flex gap-4">{[1,2,3,4].map((year) => <label key={year} className="flex gap-2"><input type="checkbox" checked={years.includes(year)} onChange={(event) => setYears((current) => event.target.checked ? [...current, year] : current.filter((item) => item !== year))} />{year}</label>)}</div></fieldset>
      <label className="block text-sm">Cover image<input type="file" accept="image/*" onChange={(event) => upload(event.target.files?.[0])} className="mt-1 block" /></label>{cover && <div className="relative h-48 w-36"><Image src={cover} alt="Cover preview" fill sizes="144px" className="rounded object-cover" /></div>}
      <fieldset><legend className="text-sm font-medium">Initial copies</legend><div className="mt-2 space-y-2">{copies.map((copy, index) => <Input key={index} id={`copy-${index}`} label={`Accession number ${index + 1}`} value={copy} onChange={(event) => setCopies((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} />)}<Button type="button" variant="secondary" onClick={() => setCopies((current) => [...current, ""])}>Add copy</Button></div></fieldset>
      <Button type="submit" disabled={createMutation.isPending || uploadMutation.isPending}>{createMutation.isPending ? "Creating..." : "Create book"}</Button>
    </form>
  );
}
