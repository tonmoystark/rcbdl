"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types/api";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable, Pagination } from "@/components/ui/data-table";
import { ErrorBanner } from "@/components/ui/feedback";
import { queryKeys } from "@/lib/query-keys";

type Student = {
  id: string;
  roll: string;
  session: string;
  academicYear: number;
  status: string;
  user: { name: string; email: string };
};

export default function AdminStudentsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    roll: "",
    session: "",
    academicYear: "1",
  });
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const query = new URLSearchParams(params);
  const studentsQuery = useQuery({
    queryKey: queryKeys.students.list(Object.fromEntries(query)),
    queryFn: () =>
      apiFetch<PaginatedResponse<Student>>(`/api/admin/students?${query}`),
  });
  const students = studentsQuery.data?.data ?? [];
  const meta = studentsQuery.data?.meta ?? { page: 1, totalPages: 1 };
  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch("/api/admin/students", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          academicYear: Number(form.academicYear),
        }),
      }),
    onSuccess: () => {
      setOpen(false);
      setForm({
        name: "",
        email: "",
        roll: "",
        session: "",
        academicYear: "1",
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.students.all });
    },
    onError: (reason) =>
      setError(
        reason instanceof Error ? reason.message : "Student creation failed",
      ),
  });
  function create(event: FormEvent) {
    event.preventDefault();
    createMutation.mutate();
  }
  function filter(name: string, value: string) {
    const query = new URLSearchParams(params);
    if (value) query.set(name, value);
    else query.delete(name);
    router.push(`/admin/students?${query}`);
  }
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Students</h1>
        <Button onClick={() => setOpen(true)}>Create student</Button>
      </div>
      {(error || studentsQuery.isError) && (
        <ErrorBanner message={error || "Students could not be loaded."} />
      )}
      <div className="grid gap-3 sm:grid-cols-4">
        <input
          aria-label="Search"
          value={params.get("search") ?? ""}
          onChange={(event) => filter("search", event.target.value)}
          placeholder="Search"
          className="rounded-lg border border-border bg-surface px-3 py-2"
        />
        <input
          aria-label="Session"
          value={params.get("session") ?? ""}
          onChange={(event) => filter("session", event.target.value)}
          placeholder="Session"
          className="rounded-lg border border-border bg-surface px-3 py-2"
        />
        <input
          aria-label="Academic year"
          value={params.get("academicYear") ?? ""}
          onChange={(event) => filter("academicYear", event.target.value)}
          placeholder="Academic year"
          className="rounded-lg border border-border bg-surface px-3 py-2"
        />
        <select
          aria-label="Status"
          value={params.get("status") ?? ""}
          onChange={(event) => filter("status", event.target.value)}
          className="rounded-lg border border-border bg-surface px-3 py-2"
        >
          <option value="">All statuses</option>
          <option>ACTIVE</option>
          <option>SUSPENDED</option>
          <option>GRADUATED</option>
        </select>
      </div>
      <DataTable
        headers={["Name", "Roll", "Session", "Year", "Status", "Actions"]}
      >
        {students.map((student) => (
          <tr key={student.id} className="border-b border-border last:border-0">
            <td className="px-4 py-3">{student.user.name}</td>
            <td className="px-4 py-3">{student.roll}</td>
            <td className="px-4 py-3">{student.session}</td>
            <td className="px-4 py-3">{student.academicYear}</td>
            <td className="px-4 py-3">
              <StatusBadge status={student.status} />
            </td>
            <td className="px-4 py-3">
              <Link
                href={`/admin/students/${student.id}`}
                className="text-sm text-primary"
              >
                Manage
              </Link>
            </td>
          </tr>
        ))}
      </DataTable>
      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        onPageChange={(page) => filter("page", String(page))}
      />
      <Modal open={open} title="Create student" onClose={() => setOpen(false)}>
        <form onSubmit={create} className="space-y-3">
          <Input
            id="name"
            label="Name"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            required
          />
          <Input
            id="email"
            label="Email"
            type="email"
            value={form.email}
            onChange={(event) =>
              setForm({ ...form, email: event.target.value })
            }
            required
          />
          <Input
            id="roll"
            label="Roll"
            value={form.roll}
            onChange={(event) => setForm({ ...form, roll: event.target.value })}
            required
          />
          <Input
            id="session"
            label="Session"
            value={form.session}
            onChange={(event) =>
              setForm({ ...form, session: event.target.value })
            }
            required
          />
          <Input
            id="year"
            label="Academic year"
            type="number"
            min={1}
            max={4}
            value={form.academicYear}
            onChange={(event) =>
              setForm({ ...form, academicYear: event.target.value })
            }
            required
          />
          <p className="text-xs text-neutral">
            Temporary credentials are emailed to the student.
          </p>
          <Button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending ? "Creating..." : "Create student"}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
