export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { requestIdSchema } from "@/lib/validations/request.schema";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("STUDENT");
    const { id } = requestIdSchema.parse(await context.params);
    const student = await prisma.studentProfile.findUnique({
      where: { userId: session.user.id },
    });
    const existing = await prisma.borrowRequest.findUnique({ where: { id } });

    if (!existing || existing.studentId !== student?.id) {
      throw apiError("FORBIDDEN", "You cannot cancel this request");
    }
    if (existing.status !== "PENDING") {
      throw apiError("CONFLICT", "Only pending requests can be cancelled");
    }

    const updated = await prisma.$transaction(async (tx) => {
      const cancelled = await tx.borrowRequest.update({
        where: { id },
        data: { status: "CANCELLED" },
      });
      await logAudit(session.user.id, "REQUEST_CANCEL", "BorrowRequest", id, null, tx);
      return cancelled;
    });

    return Response.json(updated);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
