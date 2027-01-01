"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";

import { resetPassword } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ErrorBanner } from "@/components/ui/feedback";

export default function ResetPasswordPage() {
  const token = useSearchParams().get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!token) return setError("This reset link is missing or invalid.");
    if (password !== confirm) return setError("Passwords do not match.");
    const result = await resetPassword({ newPassword: password, token });
    if (result.error) setError(result.error.message ?? "This reset link has expired.");
    else setSuccess(true);
  }

  if (success) return <p className="text-center text-sm">Password reset successfully. You can now sign in.</p>;
  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <ErrorBanner message={error} />}
      <Input id="password" label="New password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required />
      <Input id="confirm" label="Confirm password" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} minLength={8} required />
      <Button type="submit" className="w-full">Reset password</Button>
    </form>
  );
}
