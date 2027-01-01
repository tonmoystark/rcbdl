"use client";

import { useEffect, useState } from "react";

import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ErrorBanner } from "@/components/ui/feedback";

type Settings = { maxLoanDays: number; maxActiveLoans: number; finePerDay: number; maxFineBeforeBlock: number; gracePeriodDays: number; maxExtensions: number; extensionDays: number; lostBookFine: number };

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    void apiFetch<Settings>("/api/settings").then(setSettings).catch((reason: Error) => setError(reason.message));
  }, []);
  async function save() {
    if (!settings) return;
    try {
      await apiFetch("/api/settings", { method: "PATCH", body: JSON.stringify(settings) });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Save failed");
    }
  }
  if (!settings) return <p>Loading...</p>;
  const fields: Array<[keyof Settings, string]> = [["maxLoanDays","Maximum loan days"],["maxActiveLoans","Maximum active loans"],["finePerDay","Fine per day"],["maxFineBeforeBlock","Maximum fine before block"],["gracePeriodDays","Grace period days"],["maxExtensions","Maximum extensions"],["extensionDays","Extension days"],["lostBookFine","Lost book fine"]];
  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="text-2xl font-semibold">Library settings</h1>
      {error && <ErrorBanner message={error} />}
      <div className="grid gap-4 sm:grid-cols-2">{fields.map(([key, label]) => <Input key={key} id={key} label={label} type="number" value={settings[key]} onChange={(event) => setSettings({ ...settings, [key]: Number(event.target.value) })} />)}</div>
      <Button onClick={save}>Save settings</Button>
    </div>
  );
}
