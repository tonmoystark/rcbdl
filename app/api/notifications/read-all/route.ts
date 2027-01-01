export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiErrorResponse } from "@/lib/api-errors";

export async function POST() {
  try {
    const session = await requireRole("ADMIN", "EMPLOYEE", "STUDENT");
    const result = await prisma.notification.updateMany({
      where: { userId: session.user.id, readAt: null },
      data: { readAt: new Date() },
    });
    return Response.json({ updatedCount: result.count });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
