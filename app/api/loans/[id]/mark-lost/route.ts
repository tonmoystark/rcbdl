export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { getLibrarySettings } from "@/lib/library-settings";
import { loanIdSchema, lostLoanSchema } from "@/lib/validations/loan.schema";
import { notify } from "@/lib/notifications";
import { sendEmail } from "@/lib/email";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN", "EMPLOYEE");
    const { id } = loanIdSchema.parse(await context.params);
    const parsed = lostLoanSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid lost-loan data", parsed.error.flatten());
    }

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
          amount: parsed.data.replacementCost ?? settings.lostBookFine,
          daysOverdue: 0,
        },
      });
      await logAudit(session.user.id, "LOAN_LOST", "Loan", id, null, tx);
      return updated;
    });

    const student = await prisma.studentProfile.findUnique({
      where: { id: result.studentId },
      select: { userId: true, user: { select: { email: true } } },
    });
    if (student) {
      await notify(
        student.userId,
        "FINE_ISSUED",
        "Lost book fine issued",
        "A replacement fine was issued for the lost book.",
      );
      await sendEmail(
        "fine-issued",
        student.user.email,
        "A replacement fine was issued for the lost book.",
      ).catch((error) => console.error("Failed to send lost-book fine email", error));
    }

    return Response.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
