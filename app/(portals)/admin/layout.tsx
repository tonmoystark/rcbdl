import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { auth } from "@/lib/auth";
import { PortalShell } from "@/components/layout/portal-shell";

export const metadata: Metadata = {
  title: "Admin Portal",
  description: "Administration tools for the Bangla Department Library.",
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/sign-in");
  if (session.user.role !== "ADMIN") redirect("/unauthorized");
  if (session.user.mustChangePassword) redirect("/change-password");
  return <PortalShell role="ADMIN" userName={session.user.name}>{children}</PortalShell>;
}
