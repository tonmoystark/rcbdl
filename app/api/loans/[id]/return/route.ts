import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { getLibrarySettings } from "@/lib/library-settings";
import { loanIdSchema, returnLoanSchema } from "@/lib/validations/loan.schema";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN", "EMPLOYEE");
    const { id } = loanIdSchema.parse(await context.params);
    const parsed = returnLoanSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid return", parsed.error.flatten());
    }

    const settings = await getLibrarySettings();
    const returnedAt = new Date();
    const millisecondsPerDay = 24 * 60 * 60 * 1000;
    const result = await prisma.$transaction(async (tx) => {
      const loan = await tx.loan.findUnique({
        where: { id },
        include: { student: { include: { user: true } } },
      });
      if (!loan) throw apiError("NOT_FOUND", "Loan not found");
      if (loan.status === "RETURNED" || loan.status === "LOST") {
        throw apiError("CONFLICT", "Loan is already closed");
      }

      const overdueDays = Math.max(
        0,
        Math.ceil((returnedAt.getTime() - loan.dueDate.getTime()) / millisecondsPerDay) -
          settings.gracePeriodDays,
      );
      const fineAmount = overdueDays * Number(settings.finePerDay);

      const copyStatus =
        parsed.data.condition === "lost"
          ? "LOST"
          : parsed.data.condition === "poor"
            ? "DAMAGED"
            : "AVAILABLE";

      const updatedLoan = await tx.loan.update({
        where: { id },
        data: {
          status: "RETURNED",
          returnedAt,
          returnedToId: session.user.id,
        },
      });
      await tx.bookCopy.update({
        where: { id: loan.copyId },
        data: { status: copyStatus },
      });

      let fine = null;
      if (fineAmount > 0) {
        fine = await tx.fine.create({
          data: {
            loanId: id,
            studentId: loan.studentId,
            amount: fineAmount,
            daysOverdue: overdueDays,
          },
        });
      }

      await logAudit(session.user.id, "LOAN_RETURN", "Loan", id, {
        condition: parsed.data.condition,
        overdueDays,
        fineAmount,
      }, tx);

      return { loan: updatedLoan, fine };
    });

    return Response.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
