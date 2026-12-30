import "server-only";

import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { apiError } from "@/lib/api-errors";
import type { Role } from "@/app/generated/prisma/client";

export async function requireRole(...allowedRoles: Role[]) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    throw apiError("UNAUTHORIZED", "Authentication required");
  }

  const role = session.user.role as Role | undefined;
  if (!role || !allowedRoles.includes(role)) {
    throw apiError("FORBIDDEN", "You do not have permission to perform this action");
  }

  return session;
}

export function requireOwnership(resourceUserId: string, currentUserId: string) {
  if (resourceUserId !== currentUserId) {
    throw apiError("FORBIDDEN", "You cannot access another user's resource");
  }
}
