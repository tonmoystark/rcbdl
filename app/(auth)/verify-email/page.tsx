"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function VerifyEmailPage() {
  const token = useSearchParams().get("token");
  const verificationQuery = useQuery({
    queryKey: ["library", "auth", "verify-email", token],
    enabled: Boolean(token),
    queryFn: async () => {
      const response = await fetch(`/api/auth/verify-email?token=${encodeURIComponent(token ?? "")}`);
      if (!response.ok) throw new Error("Email verification failed");
    },
  });
  const state = !token || verificationQuery.isError ? "error" : verificationQuery.isPending ? "pending" : "success";

  return (
    <div className="text-center text-sm">
      {state === "pending" && <p>Verifying email...</p>}
      {state === "success" && <p>Email verified. <Link href="/sign-in" className="text-primary underline">Sign in</Link></p>}
      {state === "error" && <p className="text-overdue">The verification link is missing or invalid.</p>}
    </div>
  );
}
