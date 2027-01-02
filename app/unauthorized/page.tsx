import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Unauthorized",
  description: "You do not have permission to access this area.",
};

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <section className="max-w-md text-center">
        <h1 className="text-3xl font-semibold">403 — Unauthorized</h1>
        <p className="mt-3 text-neutral">You do not have permission to access this area.</p>
        <Link href="/" className="mt-6 inline-block rounded-lg bg-primary px-4 py-2 text-white">Back to my portal</Link>
      </section>
    </main>
  );
}
