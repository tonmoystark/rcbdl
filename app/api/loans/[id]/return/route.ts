export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { getLibrarySettings } from "@/lib/library-settings";
import { calculateOverdueFine } from "@/lib/loan-policy";
import { notify } from "@/lib/notifications";
import { sendEmail } from "@/lib/email";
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
    const result = await prisma.$transaction(async (tx) => {
      const loan = await tx.loan.findUnique({
        where: { id },
        include: { student: { include: { user: true } } },
      });
      if (!loan) throw apiError("NOT_FOUND", "Loan not found");
      if (loan.status === "RETURNED" || loan.status === "LOST") {
        throw apiError("CONFLICT", "Loan is already closed");
      }

      const { daysOverdue: overdueDays, fineAmount } = calculateOverdueFine(
        returnedAt,
        loan.dueDate,
        settings.gracePeriodDays,
        Number(settings.finePerDay),
      );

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

    if (result.fine) {
      const student = await prisma.studentProfile.findUnique({
        where: { id: result.loan.studentId },
        select: { userId: true, user: { select: { email: true } } },
      });
      if (student) {
        await notify(
          student.userId,
          "FINE_ISSUED",
          "Fine issued",
          `A fine of ${result.fine.amount} was issued for this return.`,
        );
        await sendEmail(
          "fine-issued",
          student.user.email,
          `A fine of ${result.fine.amount} was issued.`,
        ).catch((error) => console.error("Failed to send fine email", error));
      }
    }

    return Response.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
