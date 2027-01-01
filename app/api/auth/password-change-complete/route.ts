export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiErrorResponse } from "@/lib/api-errors";

export async function POST() {
  try {
    const session = await requireRole("ADMIN", "EMPLOYEE", "STUDENT");

    await prisma.user.update({
      where: { id: session.user.id },
      data: { mustChangePassword: false },
    });

    return Response.json({ success: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
