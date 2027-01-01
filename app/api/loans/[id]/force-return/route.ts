export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { loanIdSchema } from "@/lib/validations/loan.schema";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN");
    const { id } = loanIdSchema.parse(await context.params);

    const result = await prisma.$transaction(async (tx) => {
      const loan = await tx.loan.findUnique({ where: { id } });
      if (!loan) throw apiError("NOT_FOUND", "Loan not found");
      if (loan.status === "RETURNED" || loan.status === "LOST") {
        throw apiError("CONFLICT", "Loan is already closed");
      }

      const updated = await tx.loan.update({
        where: { id },
        data: {
          status: "RETURNED",
          returnedAt: new Date(),
          returnedToId: session.user.id,
        },
      });
      await tx.bookCopy.update({
        where: { id: loan.copyId },
        data: { status: "AVAILABLE" },
      });
      await logAudit(session.user.id, "LOAN_FORCE_RETURN", "Loan", id, null, tx);
      return updated;
    });

    return Response.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
