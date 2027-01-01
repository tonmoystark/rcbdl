"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { changePassword } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ErrorBanner } from "@/components/ui/feedback";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (newPassword !== confirm) return setError("Passwords do not match.");
    const result = await changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
    if (result.error) return setError(result.error.message ?? "Password update failed.");
    await apiFetch("/api/auth/password-change-complete", { method: "POST" });
    router.push("/");
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <ErrorBanner message={error} />}
      <Input id="current-password" label="Temporary password" type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
      <Input id="new-password" label="New password" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={8} required />
      <Input id="confirm-password" label="Confirm new password" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} minLength={8} required />
      <Button type="submit" className="w-full">Update password</Button>
    </form>
  );
}
