import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { auth } from "@/lib/auth";
import { PortalShell } from "@/components/layout/portal-shell";

export const metadata: Metadata = {
  title: "Employee Portal",
  description: "Manage library requests, loans, and fines.",
};

export default async function EmployeeLayout({ children }: { children: ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/sign-in");
  if (!["EMPLOYEE", "ADMIN"].includes(session.user.role as string)) redirect("/unauthorized");
  if (session.user.mustChangePassword) redirect("/change-password");

  return <PortalShell role="EMPLOYEE" userName={session.user.name}>{children}</PortalShell>;
}
