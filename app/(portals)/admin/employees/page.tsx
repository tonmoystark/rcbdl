"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types/api";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable } from "@/components/ui/data-table";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ErrorBanner } from "@/components/ui/feedback";

type Employee = { id: string; designation?: string; user: { id: string; name: string; email: string; status: string; banned: boolean } };

export default function AdminEmployeesPage() {
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", designation: "" });
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const employeesQuery = useQuery({
    queryKey: ["library", "employees", "list", { limit: 100 }],
    queryFn: () => apiFetch<PaginatedResponse<Employee>>("/api/admin/employees?limit=100"),
  });
  const employees = employeesQuery.data?.data ?? [];
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["library", "employees"] });
  const createMutation = useMutation({
    mutationFn: () => apiFetch("/api/admin/employees", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => {
      setOpen(false);
      setForm({ name: "", email: "", designation: "" });
      void invalidate();
    },
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Employee creation failed"),
  });
  const actionMutation = useMutation({
    mutationFn: ({ userId, action }: { userId: string; action: "suspend" | "reactivate" | "reset-password" }) =>
      apiFetch(`/api/admin/users/${userId}/${action}`, { method: "POST" }),
    onSuccess: invalidate,
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Action failed"),
  });
  const deleteMutation = useMutation({
    mutationFn: (userId: string) => apiFetch(`/api/admin/users/${userId}`, { method: "DELETE" }),
    onSuccess: () => {
      setDeleteId(null);
      void invalidate();
    },
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Delete failed"),
  });
  function create(event: FormEvent) {
    event.preventDefault();
    createMutation.mutate();
  }
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-semibold">Employees</h1><Button onClick={() => setOpen(true)}>Create employee</Button></div>
      {(error || employeesQuery.isError) && <ErrorBanner message={error || "Employees could not be loaded."} />}
      <DataTable headers={["Name","Email","Designation","Status","Actions"]}>{employees.map((employee) => <tr key={employee.id} className="border-b border-border last:border-0"><td className="px-4 py-3">{employee.user.name}</td><td className="px-4 py-3">{employee.user.email}</td><td className="px-4 py-3">{employee.designation ?? "—"}</td><td className="px-4 py-3"><StatusBadge status={employee.user.status} /></td><td className="px-4 py-3"><div className="flex gap-2"><button type="button" onClick={() => actionMutation.mutate({ userId: employee.user.id, action: "suspend" })} className="text-sm text-overdue">Suspend</button><button type="button" onClick={() => actionMutation.mutate({ userId: employee.user.id, action: "reactivate" })} className="text-sm text-primary">Reactivate</button><button type="button" onClick={() => actionMutation.mutate({ userId: employee.user.id, action: "reset-password" })} className="text-sm text-primary">Reset</button><button type="button" onClick={() => setDeleteId(employee.user.id)} className="text-sm text-overdue">Delete</button></div></td></tr>)}</DataTable>
      <Modal open={open} title="Create employee" onClose={() => setOpen(false)}><form onSubmit={create} className="space-y-3"><Input id="name" label="Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /><Input id="email" label="Email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /><Input id="designation" label="Designation" value={form.designation} onChange={(event) => setForm({ ...form, designation: event.target.value })} /><p className="text-xs text-neutral">Temporary credentials are emailed to the employee.</p><Button type="submit" disabled={createMutation.isPending}>{createMutation.isPending ? "Creating..." : "Create employee"}</Button></form></Modal>
      <ConfirmDialog open={Boolean(deleteId)} title="Delete employee" description="This permanently deletes the employee account." confirmText="Delete" onConfirm={() => deleteId && deleteMutation.mutate(deleteId)} onClose={() => setDeleteId(null)} />
    </div>
  );
}
