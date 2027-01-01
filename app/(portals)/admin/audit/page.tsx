"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types/api";
import { formatDateTime } from "@/lib/format";
import { Modal } from "@/components/ui/modal";
import { DataTable, Pagination } from "@/components/ui/data-table";
import { ErrorBanner } from "@/components/ui/feedback";

type Audit = { id: string; actor: { name: string; email: string }; action: string; entityType: string; entityId: string; metadata: unknown; createdAt: string };

export default function AuditPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [logs, setLogs] = useState<Audit[]>([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [metadata, setMetadata] = useState<unknown>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    apiFetch<PaginatedResponse<Audit>>(`/api/admin/audit?${new URLSearchParams(params)}`)
      .then((response) => { setLogs(response.data); setMeta({ page: response.meta.page, totalPages: response.meta.totalPages }); })
      .catch((reason: Error) => setError(reason.message));
  }, [params]);
  function filter(name: string, value: string) {
    const query = new URLSearchParams(params); if (value) query.set(name, value); else query.delete(name); router.push(`/admin/audit?${query}`);
  }
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Audit logs</h1>
      {error && <ErrorBanner message={error} />}
      <div className="grid gap-3 sm:grid-cols-4"><input aria-label="Actor ID" value={params.get("actorId") ?? ""} onChange={(event) => filter("actorId", event.target.value)} placeholder="Actor ID" className="rounded-lg border border-border bg-surface px-3 py-2" /><input aria-label="Action" value={params.get("action") ?? ""} onChange={(event) => filter("action", event.target.value)} placeholder="Action" className="rounded-lg border border-border bg-surface px-3 py-2" /><input aria-label="Entity type" value={params.get("entityType") ?? ""} onChange={(event) => filter("entityType", event.target.value)} placeholder="Entity type" className="rounded-lg border border-border bg-surface px-3 py-2" /><input aria-label="From" type="datetime-local" value={params.get("from") ?? ""} onChange={(event) => filter("from", event.target.value)} className="rounded-lg border border-border bg-surface px-3 py-2" /></div>
      <DataTable headers={["Time","Actor","Action","Entity","Metadata"]}>{logs.map((log) => <tr key={log.id} className="border-b border-border last:border-0"><td className="px-4 py-3">{formatDateTime(log.createdAt)}</td><td className="px-4 py-3">{log.actor.name}</td><td className="px-4 py-3">{log.action}</td><td className="px-4 py-3">{log.entityType} · {log.entityId}</td><td className="px-4 py-3"><button type="button" onClick={() => setMetadata(log.metadata)} className="text-sm text-primary">View JSON</button></td></tr>)}</DataTable>
      <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={(page) => filter("page", String(page))} />
      <Modal open={metadata !== null} title="Audit metadata" onClose={() => setMetadata(null)}><pre className="max-h-96 overflow-auto rounded bg-surface-muted p-4 text-xs">{JSON.stringify(metadata, null, 2)}</pre></Modal>
    </div>
  );
}
