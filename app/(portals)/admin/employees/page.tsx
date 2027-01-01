"use client";

import { useEffect, useState, type FormEvent } from "react";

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
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", designation: "" });
  const [error, setError] = useState("");
  useEffect(() => {
    void apiFetch<PaginatedResponse<Employee>>("/api/admin/employees?limit=100").then((response) => setEmployees(response.data)).catch((reason: Error) => setError(reason.message));
  }, []);
  async function create(event: FormEvent) {
    event.preventDefault();
    try {
      await apiFetch("/api/admin/employees", { method: "POST", body: JSON.stringify(form) });
      setOpen(false); setForm({ name: "", email: "", designation: "" });
      const response = await apiFetch<PaginatedResponse<Employee>>("/api/admin/employees?limit=100"); setEmployees(response.data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Employee creation failed");
    }
  }
  async function userAction(userId: string, action: "suspend" | "reactivate" | "reset-password") {
    try {
      await apiFetch(`/api/admin/users/${userId}/${action}`, { method: "POST" });
      const response = await apiFetch<PaginatedResponse<Employee>>("/api/admin/employees?limit=100"); setEmployees(response.data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Action failed");
    }
  }
  async function remove() {
    if (!deleteId) return;
    try {
      await apiFetch(`/api/admin/users/${deleteId}`, { method: "DELETE" });
      setEmployees((current) => current.filter((employee) => employee.user.id !== deleteId)); setDeleteId(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Delete failed");
    }
  }
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-semibold">Employees</h1><Button onClick={() => setOpen(true)}>Create employee</Button></div>
      {error && <ErrorBanner message={error} />}
      <DataTable headers={["Name","Email","Designation","Status","Actions"]}>{employees.map((employee) => <tr key={employee.id} className="border-b border-border last:border-0"><td className="px-4 py-3">{employee.user.name}</td><td className="px-4 py-3">{employee.user.email}</td><td className="px-4 py-3">{employee.designation ?? "—"}</td><td className="px-4 py-3"><StatusBadge status={employee.user.status} /></td><td className="px-4 py-3"><div className="flex gap-2"><button type="button" onClick={() => userAction(employee.user.id, "suspend")} className="text-sm text-overdue">Suspend</button><button type="button" onClick={() => userAction(employee.user.id, "reactivate")} className="text-sm text-primary">Reactivate</button><button type="button" onClick={() => userAction(employee.user.id, "reset-password")} className="text-sm text-primary">Reset</button><button type="button" onClick={() => setDeleteId(employee.user.id)} className="text-sm text-overdue">Delete</button></div></td></tr>)}</DataTable>
      <Modal open={open} title="Create employee" onClose={() => setOpen(false)}><form onSubmit={create} className="space-y-3"><Input id="name" label="Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /><Input id="email" label="Email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /><Input id="designation" label="Designation" value={form.designation} onChange={(event) => setForm({ ...form, designation: event.target.value })} /><p className="text-xs text-neutral">Temporary credentials are emailed to the employee.</p><Button type="submit">Create employee</Button></form></Modal>
      <ConfirmDialog open={Boolean(deleteId)} title="Delete employee" description="This permanently deletes the employee account." confirmText="Delete" onConfirm={remove} onClose={() => setDeleteId(null)} />
    </div>
  );
}
