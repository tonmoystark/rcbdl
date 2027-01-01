export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { rejectBorrowRequestSchema, requestIdSchema } from "@/lib/validations/request.schema";
import { notify } from "@/lib/notifications";
import { sendEmail } from "@/lib/email";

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
      const current = await tx.borrowRequest.findUnique({
        where: { id },
        include: { student: { include: { user: true } }, book: true },
      });
      if (!current) throw apiError("NOT_FOUND", "Request not found");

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
      return current;
    });

    await notify(
      result.student.userId,
      "REQUEST_REJECTED",
      "Borrow request rejected",
      `"${result.book.title}" was rejected. Reason: ${parsed.data.reason}`,
    );
    await sendEmail(
      "request-rejected",
      result.student.user.email,
      `"${result.book.title}" was rejected. Reason: ${parsed.data.reason}`,
    ).catch((error) => console.error("Failed to send rejection email", error));

    return Response.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
