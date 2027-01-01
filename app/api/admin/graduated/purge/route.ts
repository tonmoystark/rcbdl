export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { graduatedPurgeSchema } from "@/lib/validations/purge.schema";

export async function POST(request: Request) {
  try {
    const session = await requireRole("ADMIN");
    const parsed = graduatedPurgeSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid purge request", parsed.error.flatten());
    }

    const graduates = await prisma.studentProfile.findMany({
      where: {
        session: parsed.data.session,
        status: "GRADUATED",
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        loans: {
          include: { book: { select: { title: true } }, fine: true },
        },
        fines: true,
      },
    });

    const blocked = graduates.filter(
      (graduate) =>
        graduate.loans.some((loan) =>
          loan.status === "ACTIVE" || loan.status === "OVERDUE",
        ) ||
        graduate.fines.some((fine) => fine.status === "UNPAID"),
    );

    if (blocked.length > 0) {
      throw apiError(
        "POLICY_VIOLATION",
        "Graduates with active loans or unpaid fines cannot be purged",
      );
    }

    const snapshot = graduates.map((graduate) => ({
      studentId: graduate.id,
      userId: graduate.user.id,
      name: graduate.user.name,
      email: graduate.user.email,
      roll: graduate.roll,
      session: graduate.session,
      graduatedAt: graduate.graduatedAt,
      loans: graduate.loans.map((loan) => ({
        id: loan.id,
        bookTitle: loan.book.title,
        issuedAt: loan.issuedAt,
        dueDate: loan.dueDate,
        returnedAt: loan.returnedAt,
        status: loan.status,
      })),
      fines: graduate.fines.map((fine) => ({
        id: fine.id,
        amount: fine.amount,
        status: fine.status,
      })),
    }));

    if (parsed.data.dryRun) {
      return Response.json({
        dryRun: true,
        count: graduates.length,
        snapshot,
      });
    }

    await prisma.$transaction(async (tx) => {
      await logAudit(
        session.user.id,
        "PURGE_GRADUATES",
        "StudentProfile",
        parsed.data.session,
        {
          session: parsed.data.session,
          count: graduates.length,
          snapshot,
        },
        tx,
      );

      await tx.user.deleteMany({
        where: {
          id: { in: graduates.map((graduate) => graduate.user.id) },
        },
      });
    });

    return Response.json({
      dryRun: false,
      deletedCount: graduates.length,
      snapshot,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
