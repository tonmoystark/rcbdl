export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { getLibrarySettings } from "@/lib/library-settings";
import { extendLoanSchema, loanIdSchema } from "@/lib/validations/loan.schema";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN", "EMPLOYEE");
    const { id } = loanIdSchema.parse(await context.params);
    const parsed = extendLoanSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid extension", parsed.error.flatten());
    }

    const settings = await getLibrarySettings();
    if (parsed.data.days > settings.extensionDays) {
      throw apiError("POLICY_VIOLATION", "Extension exceeds the configured maximum");
    }

    const loan = await prisma.loan.findUnique({ where: { id } });
    if (!loan) throw apiError("NOT_FOUND", "Loan not found");
    if (loan.status === "RETURNED" || loan.status === "LOST") {
      throw apiError("CONFLICT", "Closed loans cannot be extended");
    }
    if (loan.extensions >= settings.maxExtensions) {
      throw apiError("POLICY_VIOLATION", "Maximum extension count reached");
    }

    const updated = await prisma.$transaction(async (tx) => {
      const extended = await tx.loan.update({
        where: { id },
        data: {
          dueDate: new Date(loan.dueDate.getTime() + parsed.data.days * 24 * 60 * 60 * 1000),
          extensions: { increment: 1 },
        },
      });
      await logAudit(session.user.id, "LOAN_EXTEND", "Loan", id, {
        days: parsed.data.days,
      }, tx);
      return extended;
    });

    return Response.json(updated);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
