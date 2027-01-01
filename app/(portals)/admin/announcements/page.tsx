"use client";

import { useEffect, useState, type FormEvent } from "react";

import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Card } from "@/components/ui/card";
import { ErrorBanner } from "@/components/ui/feedback";
import { formatDateTime } from "@/lib/format";

type Announcement = { id: string; title: string; body: string; roleTarget?: string; yearTarget?: number; expiresAt?: string; createdAt: string };

export default function AnnouncementsPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [roleTarget, setRoleTarget] = useState("");
  const [yearTarget, setYearTarget] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      setItems(await apiFetch<Announcement[]>("/api/admin/announcements"));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Load failed");
    }
  }
  useEffect(() => {
    let active = true;
    apiFetch<Announcement[]>("/api/admin/announcements")
      .then((response) => active && setItems(response))
      .catch((reason: Error) => active && setError(reason.message));
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await apiFetch("/api/admin/announcements", { method: "POST", body: JSON.stringify({ title, body, roleTarget: roleTarget || undefined, yearTarget: yearTarget ? Number(yearTarget) : undefined, expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined }) });
      setTitle(""); setBody(""); setRoleTarget(""); setYearTarget(""); setExpiresAt(""); await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Announcement failed");
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Announcements</h1>
      {error && <ErrorBanner message={error} />}
      <Card><form onSubmit={submit} className="space-y-4"><Input id="title" label="Title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required /><label className="block text-sm">Body<textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={5000} required className="mt-1 min-h-32 w-full rounded-lg border border-border bg-surface p-3" /></label><div className="grid gap-4 sm:grid-cols-3"><label className="text-sm">Role target<select value={roleTarget} onChange={(event) => setRoleTarget(event.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"><option value="">All roles</option><option>STUDENT</option><option>EMPLOYEE</option><option>ADMIN</option></select></label><Input id="year" label="Academic year" type="number" min={1} max={4} value={yearTarget} onChange={(event) => setYearTarget(event.target.value)} /><Input id="expires" label="Expires at" type="datetime-local" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} /></div><Button type="submit">Send announcement</Button></form></Card>
      <div className="space-y-3">{items.map((item) => <Card key={item.id}><h2 className="font-semibold">{item.title}</h2><p className="mt-1 text-sm">{item.body}</p><p className="mt-2 text-xs text-neutral">{formatDateTime(item.createdAt)} · {item.roleTarget ?? "All roles"} · Year {item.yearTarget ?? "All"}</p></Card>)}</div>
    </div>
  );
}
