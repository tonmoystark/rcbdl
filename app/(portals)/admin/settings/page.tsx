"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ErrorBanner } from "@/components/ui/feedback";

type Settings = { maxLoanDays: number; maxActiveLoans: number; finePerDay: number; maxFineBeforeBlock: number; gracePeriodDays: number; maxExtensions: number; extensionDays: number; lostBookFine: number };

export default function AdminSettingsPage() {
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({
    queryKey: ["library", "settings"],
    queryFn: () => apiFetch<Settings>("/api/settings"),
  });

  if (settingsQuery.isPending) return <p>Loading...</p>;
  if (settingsQuery.isError) return <ErrorBanner message="Settings could not be loaded." />;
  return <SettingsEditor initialSettings={settingsQuery.data} error={error} setError={setError} queryClient={queryClient} />;
}

function SettingsEditor({
  initialSettings,
  error,
  setError,
  queryClient,
}: {
  initialSettings: Settings;
  error: string;
  setError: (error: string) => void;
  queryClient: ReturnType<typeof useQueryClient>;
}) {
  const [settings, setSettings] = useState(initialSettings);
  const saveMutation = useMutation({
    mutationFn: (value: Settings) => apiFetch("/api/settings", { method: "PATCH", body: JSON.stringify(value) }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["library", "settings"] }),
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Save failed"),
  });
  const fields: Array<[keyof Settings, string]> = [["maxLoanDays","Maximum loan days"],["maxActiveLoans","Maximum active loans"],["finePerDay","Fine per day"],["maxFineBeforeBlock","Maximum fine before block"],["gracePeriodDays","Grace period days"],["maxExtensions","Maximum extensions"],["extensionDays","Extension days"],["lostBookFine","Lost book fine"]];
  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="text-2xl font-semibold">Library settings</h1>
      {error && <ErrorBanner message={error} />}
      <div className="grid gap-4 sm:grid-cols-2">{fields.map(([key, label]) => <Input key={key} id={key} label={label} type="number" value={settings[key]} onChange={(event) => setSettings({ ...settings, [key]: Number(event.target.value) })} />)}</div>
      <Button onClick={() => saveMutation.mutate(settings)} disabled={saveMutation.isPending}>{saveMutation.isPending ? "Saving..." : "Save settings"}</Button>
    </div>
  );
}
