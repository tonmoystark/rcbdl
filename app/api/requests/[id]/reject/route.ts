import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { rejectBorrowRequestSchema, requestIdSchema } from "@/lib/validations/request.schema";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN", "EMPLOYEE");
    const { id } = requestIdSchema.parse(await context.params);
    const parsed = rejectBorrowRequestSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid rejection", parsed.error.flatten());
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.borrowRequest.updateMany({
        where: { id, status: "PENDING" },
        data: {
          status: "REJECTED",
          rejectionReason: parsed.data.reason,
        },
      });
      if (updated.count !== 1) {
        throw apiError("CONFLICT", "Request is no longer pending");
      }
      await logAudit(session.user.id, "REQUEST_REJECT", "BorrowRequest", id, {
        reason: parsed.data.reason,
      }, tx);
      return tx.borrowRequest.findUnique({ where: { id } });
    });

    return Response.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
