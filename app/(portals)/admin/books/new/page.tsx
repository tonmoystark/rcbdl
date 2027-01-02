"use client";

import { useState, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, UploadCloud, X } from "lucide-react";

import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ErrorBanner } from "@/components/ui/feedback";
import { Card } from "@/components/ui/card";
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
      return apiFetch<{ url: string }>("/api/upload/cover", {
        method: "POST",
        body: form,
      });
    },
    onSuccess: (response) => setCover(response.url),
    onError: (reason) =>
      setError(reason instanceof Error ? reason.message : "Upload failed"),
  });
  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch("/api/books", {
        method: "POST",
        body: JSON.stringify({
          title,
          author,
          isbn: isbn || undefined,
          publisher: publisher || undefined,
          edition: edition || undefined,
          category: category || undefined,
          description: description || undefined,
          coverImage: cover || undefined,
          allowedYears: years,
          copies: copies
            .filter(Boolean)
            .map((accessionNo) => ({ accessionNo })),
        }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.books.all });
      router.push("/admin/books");
    },
    onError: (reason) =>
      setError(
        reason instanceof Error ? reason.message : "Book creation failed",
      ),
  });

  async function upload(file?: File) {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024)
      return setError("Cover must be an image smaller than 2MB.");
    uploadMutation.mutate(file);
  }

  function dropCover(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    void upload(event.dataTransfer.files?.[0]);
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
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id="title"
          label="Title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
        />
        <Input
          id="author"
          label="Author"
          value={author}
          onChange={(event) => setAuthor(event.target.value)}
          required
        />
        <Input
          id="isbn"
          label="ISBN"
          value={isbn}
          onChange={(event) => setIsbn(event.target.value)}
        />
        <Input
          id="publisher"
          label="Publisher"
          value={publisher}
          onChange={(event) => setPublisher(event.target.value)}
        />
        <Input
          id="edition"
          label="Edition"
          value={edition}
          onChange={(event) => setEdition(event.target.value)}
        />
        <Input
          id="category"
          label="Category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        />
      </div>
      <label className="block text-sm">
        Description
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="mt-1 min-h-24 w-full rounded-lg border border-border bg-surface p-3"
        />
      </label>
      <Card className="p-4">
        <fieldset>
          <legend className="font-medium">Allowed academic years</legend>
          <p className="mt-1 text-sm text-neutral">
            Select which academic years can borrow this book.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((year) => (
            <label
              key={year}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition ${
                years.includes(year)
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-border bg-surface hover:border-primary"
              }`}
            >
              <input
                type="checkbox"
                checked={years.includes(year)}
                onChange={(event) =>
                  setYears((current) =>
                    event.target.checked
                      ? [...current, year]
                      : current.filter((item) => item !== year),
                  )
                }
                className="size-4 accent-primary"
              />
              <span className="font-medium">Year {year}</span>
            </label>
          ))}
          </div>
        </fieldset>
      </Card>
      <Card className="p-4">
        <div className="mb-3">
          <h2 className="font-medium">Cover image</h2>
          <p className="mt-1 text-sm text-neutral">
            JPG, PNG, GIF or WebP. Maximum size: 2MB.
          </p>
        </div>
        {cover ? (
          <div className="flex flex-col items-start gap-4 sm:flex-row">
            <div className="relative h-48 w-36 overflow-hidden rounded-lg border border-border bg-surface-muted">
              <Image
                src={cover}
                alt="Cover preview"
                fill
                sizes="144px"
                className="object-cover"
              />
            </div>
            <div className="space-y-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setCover("")}
                className="gap-2"
              >
                <X size={16} />
                Remove cover
              </Button>
              <p className="text-xs text-neutral">
                Upload a different image below to replace it.
              </p>
            </div>
          </div>
        ) : (
          <label
            htmlFor="cover-image"
            className={`flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-surface-muted p-6 text-center transition hover:border-primary hover:bg-primary-soft ${
              uploadMutation.isPending ? "pointer-events-none opacity-60" : ""
            }`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={dropCover}
          >
            {uploadMutation.isPending ? (
              <UploadCloud size={32} className="mb-3 animate-pulse text-primary" />
            ) : (
              <ImagePlus size={32} className="mb-3 text-primary" />
            )}
            <span className="font-medium">
              {uploadMutation.isPending
                ? "Uploading cover..."
                : "Click to choose a cover image"}
            </span>
            <span className="mt-1 text-sm text-neutral">
              or drag and drop an image here
            </span>
          </label>
        )}
        <input
          id="cover-image"
          type="file"
          accept="image/*"
          onChange={(event) => upload(event.target.files?.[0])}
          disabled={uploadMutation.isPending}
          className={cover ? "mt-3 block w-full text-sm" : "sr-only"}
        />
      </Card>
      <fieldset>
        <legend className="text-sm font-medium">Initial copies</legend>
        <div className="mt-2 space-y-2">
          {copies.map((copy, index) => (
            <Input
              key={index}
              id={`copy-${index}`}
              label={`Accession number ${index + 1}`}
              value={copy}
              onChange={(event) =>
                setCopies((current) =>
                  current.map((item, itemIndex) =>
                    itemIndex === index ? event.target.value : item,
                  ),
                )
              }
            />
          ))}
          <Button
            type="button"
            variant="secondary"
            onClick={() => setCopies((current) => [...current, ""])}
          >
            Add copy
          </Button>
        </div>
      </fieldset>
      <Button
        type="submit"
        disabled={createMutation.isPending || uploadMutation.isPending}
      >
        {createMutation.isPending ? "Creating..." : "Create book"}
      </Button>
    </form>
  );
}
