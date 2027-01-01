export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { getLibrarySettings } from "@/lib/library-settings";
import { notify } from "@/lib/notifications";
import { sendEmail } from "@/lib/email";
import { approveBorrowRequestSchema, requestIdSchema } from "@/lib/validations/request.schema";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN", "EMPLOYEE");
    const { id } = requestIdSchema.parse(await context.params);
    const parsed = approveBorrowRequestSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid approval", parsed.error.flatten());
    }

    const settings = await getLibrarySettings();
    const dueDate = new Date(parsed.data.dueDate);
    const maximumDueDate = new Date(Date.now() + settings.maxLoanDays * 24 * 60 * 60 * 1000);
    if (dueDate > maximumDueDate) {
      throw apiError("POLICY_VIOLATION", "Due date exceeds the configured maximum");
    }

    const result = await prisma.$transaction(async (tx) => {
      const borrowRequest = await tx.borrowRequest.findUnique({
        where: { id },
        include: { student: { include: { user: true } }, book: true },
      });
      if (!borrowRequest) throw apiError("NOT_FOUND", "Request not found");
      if (borrowRequest.status !== "PENDING") {
        throw apiError("CONFLICT", "Request is no longer pending");
      }

      const copy = parsed.data.copyId
        ? await tx.bookCopy.findFirst({
            where: {
              id: parsed.data.copyId,
              bookId: borrowRequest.bookId,
              status: "AVAILABLE",
            },
          })
        : await tx.bookCopy.findFirst({
            where: { bookId: borrowRequest.bookId, status: "AVAILABLE" },
          });

      if (!copy) throw apiError("CONFLICT", "No available copy");

      const requestUpdate = await tx.borrowRequest.updateMany({
        where: { id, status: "PENDING" },
        data: {
          status: "APPROVED",
          approvedById: session.user.id,
          approvedAt: new Date(),
          dueDate,
        },
      });
      if (requestUpdate.count !== 1) {
        throw apiError("CONFLICT", "Request was already processed");
      }

      const copyUpdate = await tx.bookCopy.updateMany({
        where: { id: copy.id, status: "AVAILABLE" },
        data: { status: "ISSUED" },
      });
      if (copyUpdate.count !== 1) {
        throw apiError("CONFLICT", "Copy is no longer available");
      }

      const loan = await tx.loan.create({
        data: {
          requestId: id,
          studentId: borrowRequest.studentId,
          bookId: borrowRequest.bookId,
          copyId: copy.id,
          issuedById: session.user.id,
          dueDate,
        },
      });
      await logAudit(session.user.id, "REQUEST_APPROVE", "BorrowRequest", id, {
        loanId: loan.id,
        copyId: copy.id,
        dueDate,
      }, tx);
      return { borrowRequest, loan };
    });

    await notify(
      result.borrowRequest.student.userId,
      "REQUEST_APPROVED",
      "Borrow request approved",
      `"${result.borrowRequest.book.title}" was approved. Due date: ${result.loan.dueDate.toISOString()}.`,
    );
    await sendEmail(
      "request-approved",
      result.borrowRequest.student.user.email,
      `"${result.borrowRequest.book.title}" was approved. Due date: ${result.loan.dueDate.toISOString()}.`,
    ).catch((error) => console.error("Failed to send approval email", error));

    return Response.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
