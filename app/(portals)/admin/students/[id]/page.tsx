"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/status-badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ErrorBanner } from "@/components/ui/feedback";

type Student = { id: string; userId: string; roll: string; session: string; academicYear: number; phone?: string; guardianPhone?: string; borrowAccess: boolean; status: string; user: { name: string; email: string; status: string }; loans: unknown[]; fines: unknown[] };

export default function AdminStudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [student, setStudent] = useState<Student | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    void apiFetch<Student>(`/api/admin/students/${id}`).then(setStudent).catch((reason: Error) => setError(reason.message));
  }, [id]);
  async function action(path: string) {
    try {
      await apiFetch(path, { method: "POST" });
      const refreshed = await apiFetch<Student>(`/api/admin/students/${id}`);
      setStudent(refreshed);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Action failed");
    }
  }
  async function toggleBorrowAccess() {
    if (!student) return;
    try {
      await apiFetch(`/api/admin/students/${id}/borrow-access`, {
        method: "POST",
        body: JSON.stringify({ borrowAccess: !student.borrowAccess }),
      });
      setStudent({ ...student, borrowAccess: !student.borrowAccess });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Borrow access update failed");
    }
  }
  async function save() {
    if (!student) return;
    try {
      await apiFetch(`/api/admin/students/${id}`, { method: "PATCH", body: JSON.stringify({ roll: student.roll, session: student.session, academicYear: student.academicYear, phone: student.phone, guardianPhone: student.guardianPhone }) });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Save failed");
    }
  }
  async function remove() {
    if (!student) return;
    try {
      await apiFetch(`/api/admin/users/${student.userId}`, { method: "DELETE" });
      setDeleteOpen(false);
      router.push("/admin/students");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Delete failed");
    }
  }
  if (!student) return <p>Loading...</p>;
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-semibold">{student.user.name}</h1><p className="text-sm text-neutral">{student.user.email}</p></div><StatusBadge status={student.status} /></div>
      {error && <ErrorBanner message={error} />}
      <div className="grid max-w-2xl gap-4 sm:grid-cols-2"><Input id="roll" label="Roll" value={student.roll} onChange={(event) => setStudent({ ...student, roll: event.target.value })} /><Input id="session" label="Session" value={student.session} onChange={(event) => setStudent({ ...student, session: event.target.value })} /><Input id="year" label="Academic year" type="number" min={1} max={4} value={student.academicYear} onChange={(event) => setStudent({ ...student, academicYear: Number(event.target.value) })} /><Input id="phone" label="Phone" value={student.phone ?? ""} onChange={(event) => setStudent({ ...student, phone: event.target.value })} /></div>
      <div className="flex flex-wrap gap-2"><Button onClick={save}>Save profile</Button><Button variant="secondary" onClick={toggleBorrowAccess}>{student.borrowAccess ? "Block borrowing" : "Allow borrowing"}</Button><Button variant="secondary" onClick={() => action(`/api/admin/users/${student.userId}/suspend`)}>Suspend</Button><Button variant="secondary" onClick={() => action(`/api/admin/users/${student.userId}/reactivate`)}>Reactivate</Button><Button variant="secondary" onClick={() => action(`/api/admin/users/${student.userId}/reset-password`)}>Reset password</Button><Button variant="secondary" onClick={() => action(`/api/admin/students/${id}/promote`)}>Promote</Button><Button variant="danger" onClick={() => setDeleteOpen(true)}>Delete user</Button></div>
      <ConfirmDialog open={deleteOpen} title="Delete student" description="This permanently deletes the user and related library records." typedConfirmation={student.user.email} confirmText="Delete permanently" onConfirm={remove} onClose={() => setDeleteOpen(false)} />
    </div>
  );
}
