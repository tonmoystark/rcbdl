"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function VerifyEmailPage() {
  const token = useSearchParams().get("token");
  const [state, setState] = useState<"pending" | "success" | "error">(
    token ? "pending" : "error",
  );

  useEffect(() => {
    if (!token) return;
    void fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then((response) => setState(response.ok ? "success" : "error"))
      .catch(() => setState("error"));
  }, [token]);

  return (
    <div className="text-center text-sm">
      {state === "pending" && <p>Verifying email...</p>}
      {state === "success" && <p>Email verified. <Link href="/sign-in" className="text-primary underline">Sign in</Link></p>}
      {state === "error" && <p className="text-overdue">The verification link is missing or invalid.</p>}
    </div>
  );
}
