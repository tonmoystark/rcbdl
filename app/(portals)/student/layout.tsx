import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { auth } from "@/lib/auth";
import { PortalShell } from "@/components/layout/portal-shell";

export default async function StudentLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/sign-in");
  if (session.user.role !== "STUDENT") redirect("/unauthorized");
  if (session.user.mustChangePassword) redirect("/change-password");

  return (
    <PortalShell role="STUDENT" userName={session.user.name}>
      {children}
    </PortalShell>
  );
}
