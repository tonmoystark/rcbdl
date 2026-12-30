import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { getLibrarySettings } from "@/lib/library-settings";
import { loanIdSchema } from "@/lib/validations/loan.schema";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN", "EMPLOYEE");
    const { id } = loanIdSchema.parse(await context.params);

    const result = await prisma.$transaction(async (tx) => {
      const loan = await tx.loan.findUnique({ where: { id } });
      if (!loan) throw apiError("NOT_FOUND", "Loan not found");
      if (loan.status === "LOST" || loan.status === "RETURNED") {
        throw apiError("CONFLICT", "Loan is already closed");
      }

      const settings = await getLibrarySettings();
      const updated = await tx.loan.update({
        where: { id },
        data: { status: "LOST" },
      });
      await tx.bookCopy.update({
        where: { id: loan.copyId },
        data: { status: "LOST" },
      });
      await tx.fine.create({
        data: {
          loanId: id,
          studentId: loan.studentId,
          amount: settings.maxFineBeforeBlock,
          daysOverdue: 0,
        },
      });
      await logAudit(session.user.id, "LOAN_LOST", "Loan", id, null, tx);
      return updated;
    });

    return Response.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
