"use client";

import { useState, type FormEvent } from "react";

import { forgetPassword } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ErrorBanner } from "@/components/ui/feedback";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const result = await forgetPassword({ email, redirectTo: "/reset-password" });
    if (result.error) setError(result.error.message ?? "Could not send reset email");
    else setSent(true);
  }

  if (sent) return <p className="text-center text-sm">If that account exists, a password reset link has been sent.</p>;
  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <ErrorBanner message={error} />}
      <Input id="email" label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
      <Button type="submit" className="w-full">Send reset link</Button>
    </form>
  );
}
