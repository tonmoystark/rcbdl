"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { ErrorBanner } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

type Graduate = { id: string; user: { name: string; email: string }; roll: string; eligibleForPurge: boolean; activeLoans: unknown[]; unpaidFines: unknown[] };
type DryRun = { dryRun: boolean; count: number; snapshot: unknown[] };

export default function GraduatedPurgePage() {
  const [session, setSession] = useState("");
  const [dryRun, setDryRun] = useState<DryRun | null>(null);
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [loadedSession, setLoadedSession] = useState("");
  const queryClient = useQueryClient();
  const graduatesQuery = useQuery({
    queryKey: [...queryKeys.graduated.all, loadedSession],
    enabled: Boolean(loadedSession),
    queryFn: () => apiFetch<Graduate[]>(`/api/admin/graduated?session=${encodeURIComponent(loadedSession)}`),
  });
  const graduates = graduatesQuery.data ?? [];
  const dryRunMutation = useMutation({
    mutationFn: () => apiFetch<DryRun>("/api/admin/graduated/purge", { method: "POST", body: JSON.stringify({ session, dryRun: true }) }),
    onSuccess: (result) => setDryRun(result),
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Dry run failed"),
  });
  const purgeMutation = useMutation({
    mutationFn: () => apiFetch("/api/admin/graduated/purge", { method: "POST", body: JSON.stringify({ session, dryRun: false }) }),
    onSuccess: () => {
      setDryRun(null);
      setConfirmation("");
      void queryClient.invalidateQueries({ queryKey: queryKeys.graduated.all });
    },
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Purge failed"),
  });

  function load() {
    setError("");
    setLoadedSession(session);
  }

  function runDryRun() {
    setError("");
    dryRunMutation.mutate();
  }

  function download(format: "json" | "csv") {
    if (!dryRun) return;
    const content = format === "json" ? JSON.stringify(dryRun.snapshot, null, 2) : ["studentId,name,email,roll,session", ...dryRun.snapshot.map((item) => {
      const graduate = item as { studentId: string; name: string; email: string; roll: string; session: string };
      return [graduate.studentId, graduate.name, graduate.email, graduate.roll, graduate.session].map((value) => `"${String(value).replaceAll("\"", "\"\"")}"`).join(",");
    })].join("\n");
    const url = URL.createObjectURL(new Blob([content], { type: format === "json" ? "application/json" : "text/csv" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `graduates-${session}.${format}`; anchor.click(); URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Graduated purge</h1>
      {(error || graduatesQuery.isError) && <ErrorBanner message={error || "Graduates could not be loaded."} />}
      <Card className="flex gap-3"><Input id="session" label="Session" value={session} onChange={(event) => setSession(event.target.value)} required /><Button onClick={load} disabled={!session}>Load graduates</Button></Card>
      <div className="space-y-2">{graduates.map((graduate) => <Card key={graduate.id}><div className="flex items-center justify-between"><div><p className="font-semibold">{graduate.user.name}</p><p className="text-sm text-neutral">{graduate.roll} · {graduate.user.email}</p></div><StatusBadge status={graduate.eligibleForPurge ? "ACTIVE" : "SUSPENDED"} /></div></Card>)}</div>
      {graduates.length > 0 && <Card><h2 className="font-semibold">Step 1: Dry run</h2><Button className="mt-3" onClick={runDryRun} disabled={dryRunMutation.isPending}>{dryRunMutation.isPending ? "Running..." : "Run dry run"}</Button>{dryRun && <div className="mt-4 space-y-3"><p>{dryRun.count} graduate records are eligible.</p><div className="flex gap-2"><Button variant="secondary" onClick={() => download("json")}>Download JSON</Button><Button variant="secondary" onClick={() => download("csv")}>Download CSV</Button></div><Input id="confirmation" label={`Type PURGE ${session}`} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /><Button variant="danger" disabled={confirmation !== `PURGE ${session}` || purgeMutation.isPending} onClick={() => purgeMutation.mutate()}>{purgeMutation.isPending ? "Purging..." : "Purge graduates"}</Button></div>}</Card>}
    </div>
  );
}
