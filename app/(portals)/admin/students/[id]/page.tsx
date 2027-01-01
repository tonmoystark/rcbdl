"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/status-badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ErrorBanner } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

type Student = { id: string; userId: string; roll: string; session: string; academicYear: number; phone?: string; guardianPhone?: string; borrowAccess: boolean; status: string; user: { name: string; email: string; status: string }; loans: unknown[]; fines: unknown[] };

export default function AdminStudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const studentQuery = useQuery({
    queryKey: queryKeys.students.list({ id }),
    queryFn: () => apiFetch<Student>(`/api/admin/students/${id}`),
  });
  const student = studentQuery.data;
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.students.all });
  const actionMutation = useMutation({
    mutationFn: (path: string) => apiFetch(path, { method: "POST" }),
    onSuccess: invalidate,
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Action failed"),
  });
  const borrowAccessMutation = useMutation({
    mutationFn: (borrowAccess: boolean) =>
      apiFetch(`/api/admin/students/${id}/borrow-access`, {
        method: "POST",
        body: JSON.stringify({ borrowAccess }),
      }),
    onSuccess: invalidate,
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Borrow access update failed"),
  });
  const saveMutation = useMutation({
    mutationFn: (value: Student) =>
      apiFetch(`/api/admin/students/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ roll: value.roll, session: value.session, academicYear: value.academicYear, phone: value.phone, guardianPhone: value.guardianPhone }),
      }),
    onSuccess: invalidate,
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Save failed"),
  });
  const deleteMutation = useMutation({
    mutationFn: (userId: string) => apiFetch(`/api/admin/users/${userId}`, { method: "DELETE" }),
    onSuccess: () => {
      setDeleteOpen(false);
      void invalidate();
      router.push("/admin/students");
    },
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Delete failed"),
  });
  if (studentQuery.isPending) return <p>Loading...</p>;
  if (studentQuery.isError || !student) return <ErrorBanner message="Student could not be loaded." />;
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-semibold">{student.user.name}</h1><p className="text-sm text-neutral">{student.user.email}</p></div><StatusBadge status={student.status} /></div>
      {error && <ErrorBanner message={error} />}
      <div className="grid max-w-2xl gap-4 sm:grid-cols-2"><Input id="roll" label="Roll" value={student.roll} onChange={(event) => queryClient.setQueryData(queryKeys.students.list({ id }), (current: Student | undefined) => current ? { ...current, roll: event.target.value } : current)} /><Input id="session" label="Session" value={student.session} onChange={(event) => queryClient.setQueryData(queryKeys.students.list({ id }), (current: Student | undefined) => current ? { ...current, session: event.target.value } : current)} /><Input id="year" label="Academic year" type="number" min={1} max={4} value={student.academicYear} onChange={(event) => queryClient.setQueryData(queryKeys.students.list({ id }), (current: Student | undefined) => current ? { ...current, academicYear: Number(event.target.value) } : current)} /><Input id="phone" label="Phone" value={student.phone ?? ""} onChange={(event) => queryClient.setQueryData(queryKeys.students.list({ id }), (current: Student | undefined) => current ? { ...current, phone: event.target.value } : current)} /></div>
      <div className="flex flex-wrap gap-2"><Button onClick={() => saveMutation.mutate(student)}>Save profile</Button><Button variant="secondary" onClick={() => borrowAccessMutation.mutate(!student.borrowAccess)}>{student.borrowAccess ? "Block borrowing" : "Allow borrowing"}</Button><Button variant="secondary" onClick={() => actionMutation.mutate(`/api/admin/users/${student.userId}/suspend`)}>Suspend</Button><Button variant="secondary" onClick={() => actionMutation.mutate(`/api/admin/users/${student.userId}/reactivate`)}>Reactivate</Button><Button variant="secondary" onClick={() => actionMutation.mutate(`/api/admin/users/${student.userId}/reset-password`)}>Reset password</Button><Button variant="secondary" onClick={() => actionMutation.mutate(`/api/admin/students/${id}/promote`)}>Promote</Button><Button variant="danger" onClick={() => setDeleteOpen(true)}>Delete user</Button></div>
      <ConfirmDialog open={deleteOpen} title="Delete student" description="This permanently deletes the user and related library records." typedConfirmation={student.user.email} confirmText="Delete permanently" onConfirm={() => deleteMutation.mutate(student.userId)} onClose={() => setDeleteOpen(false)} />
    </div>
  );
}
