import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Access your Bangla Department Library account.",
};

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session?.user && !session.user.mustChangePassword) {
    const role = session.user.role as "ADMIN" | "EMPLOYEE" | "STUDENT";
    redirect(role === "ADMIN" ? "/admin" : role === "EMPLOYEE" ? "/employee" : "/student");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-lg sm:p-8">
        <header className="mb-6 text-center">
          <p className="text-sm font-medium text-primary">Rajshahi College</p>
          <h1 className="mt-1 text-xl font-semibold">Bangla Department Library</h1>
        </header>
        {children}
      </section>
    </main>
  );
}
