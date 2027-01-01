"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ErrorBanner } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

type Preview = { count: number; transitions: Record<string, number>; blocked: Array<{ id: string; name: string; academicYear: number; activeLoans: number; unpaidFines: number }> };
type Batch = { id: string; session: string; mode: string; snapshot: unknown; promotedAt: string };

export default function PromotionsPage() {
  const [session, setSession] = useState("");
  const [mode, setMode] = useState("FULL");
  const [fromYear, setFromYear] = useState("1");
  const [graduateFourth, setGraduateFourth] = useState(true);
  const [overrideOverdue, setOverrideOverdue] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [snapshot, setSnapshot] = useState<unknown>(null);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const batchesQuery = useQuery({
    queryKey: queryKeys.promotions.all,
    queryFn: () => apiFetch<Batch[]>("/api/admin/promotions"),
  });
  const batches = batchesQuery.data ?? [];
  const previewMutation = useMutation({
    mutationFn: () =>
      apiFetch<Preview>("/api/admin/promotions/preview", {
        method: "POST",
        body: JSON.stringify({ session, mode, fromYear: mode === "SINGLE_YEAR" ? Number(fromYear) : undefined }),
      }),
    onSuccess: (result) => setPreview(result),
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Preview failed"),
  });
  const executeMutation = useMutation({
    mutationFn: () =>
      apiFetch("/api/admin/promotions/execute", {
        method: "POST",
        body: JSON.stringify({ session, mode, fromYear: mode === "SINGLE_YEAR" ? Number(fromYear) : undefined, graduateFourth, overrideOverdue }),
      }),
    onSuccess: () => {
      setConfirm(false);
      setPreview(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.promotions.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.students.all });
    },
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Promotion failed"),
  });

  function runPreview() {
    setError("");
    previewMutation.mutate();
  }

  function execute() {
    setError("");
    executeMutation.mutate();
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Academic promotions</h1>
      {(error || batchesQuery.isError) && <ErrorBanner message={error || "Promotion history could not be loaded."} />}
      <Card className="grid gap-4 sm:grid-cols-2"><Input id="session" label="Session" value={session} onChange={(event) => setSession(event.target.value)} required /><label className="text-sm">Mode<select value={mode} onChange={(event) => setMode(event.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"><option>FULL</option><option>SINGLE_YEAR</option></select></label>{mode === "SINGLE_YEAR" && <Input id="from-year" label="From year" type="number" min={1} max={4} value={fromYear} onChange={(event) => setFromYear(event.target.value)} />}<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={graduateFourth} onChange={(event) => setGraduateFourth(event.target.checked)} />Graduate fourth-year students</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={overrideOverdue} onChange={(event) => setOverrideOverdue(event.target.checked)} />Override overdue/blocking checks</label><Button onClick={runPreview} disabled={!session}>Preview promotion</Button></Card>
      {preview && <Card><h2 className="font-semibold">Preview: {preview.count} students</h2><p className="mt-2 text-sm">Transitions: {Object.entries(preview.transitions).map(([key, count]) => `${key.replaceAll("_", " ")} (${count})`).join(", ")}</p>{preview.blocked.length > 0 && <div className="mt-4"><h3 className="font-medium text-overdue">Blocked students</h3>{preview.blocked.map((student) => <p key={student.id} className="text-sm">{student.name} · Year {student.academicYear} · {student.activeLoans} loans · {student.unpaidFines} fines</p>)}</div>}<Button className="mt-4" onClick={() => setConfirm(true)}>Execute promotion</Button></Card>}
      <Card><h2 className="font-semibold">Promotion history</h2><div className="mt-3 space-y-2">{batches.map((batch) => <div key={batch.id} className="flex items-center justify-between border-b border-border py-2 last:border-0"><span>{batch.session} · {batch.mode}</span><button type="button" onClick={() => setSnapshot(batch.snapshot)} className="text-sm text-primary">View snapshot</button></div>)}</div></Card>
      <ConfirmDialog open={confirm} title="Execute promotion" description="This updates student profiles and records a promotion batch." confirmText={executeMutation.isPending ? "Executing..." : "Execute"} onConfirm={execute} onClose={() => setConfirm(false)} />
      <Modal open={snapshot !== null} title="Promotion snapshot" onClose={() => setSnapshot(null)}><pre className="max-h-96 overflow-auto rounded bg-surface-muted p-4 text-xs">{JSON.stringify(snapshot, null, 2)}</pre></Modal>
    </div>
  );
}
