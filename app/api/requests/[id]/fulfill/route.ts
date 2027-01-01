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
    const session = await requireRole("ADMIN", "EMPLOYEE");
    const { id } = requestIdSchema.parse(await context.params);
    const updated = await prisma.$transaction(async (tx) => {
      const current = await tx.borrowRequest.findUnique({ where: { id } });
      if (!current) throw apiError("NOT_FOUND", "Request not found");
      if (current.status !== "APPROVED") {
        throw apiError("CONFLICT", "Only approved requests can be fulfilled");
      }

      const fulfilled = await tx.borrowRequest.update({
        where: { id },
        data: { status: "FULFILLED" },
      });
      await logAudit(session.user.id, "REQUEST_FULFILL", "BorrowRequest", id, null, tx);
      return fulfilled;
    });

    return Response.json(updated);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
