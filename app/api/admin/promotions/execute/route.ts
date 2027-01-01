export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { notify } from "@/lib/notifications";
import { promotionExecuteSchema } from "@/lib/validations/promotion.schema";

export async function POST(request: Request) {
  try {
    const session = await requireRole("ADMIN");
    const parsed = promotionExecuteSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid promotion", parsed.error.flatten());
    }

    const { session: studentSession, mode, fromYear, graduateFourth, overrideOverdue } =
      parsed.data;
    const result = await prisma.$transaction(async (tx) => {
      const students = await tx.studentProfile.findMany({
        where: {
          session: studentSession,
          status: "ACTIVE",
          ...(mode === "SINGLE_YEAR" && fromYear
            ? { academicYear: fromYear }
            : {}),
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
          loans: { where: { status: { in: ["ACTIVE", "OVERDUE"] } }, select: { id: true } },
          fines: { where: { status: "UNPAID" }, select: { id: true } },
        },
      });

      const eligible = overrideOverdue
        ? students
        : students.filter((student) => student.loans.length === 0 && student.fines.length === 0);
      const blocked = students.filter((student) => !eligible.includes(student));
      if (blocked.length > 0) {
        throw apiError("POLICY_VIOLATION", "Some students have active loans or unpaid fines");
      }

      const snapshot = eligible.map((student) => ({
        studentId: student.id,
        userId: student.user.id,
        oldYear: student.academicYear,
        newYear: student.academicYear === 4 ? null : student.academicYear + 1,
      }));

      for (const student of eligible) {
        if (student.academicYear === 4) {
          if (!graduateFourth) continue;
          await tx.studentProfile.update({
            where: { id: student.id },
            data: {
              status: "GRADUATED",
              graduatedAt: new Date(),
              borrowAccess: false,
            },
          });
        } else {
          await tx.studentProfile.update({
            where: { id: student.id },
            data: {
              academicYear: student.academicYear + 1,
              promotedAt: new Date(),
            },
          });
        }
      }

      const batch = await tx.promotionBatch.create({
        data: {
          session: studentSession,
          fromYear: mode === "SINGLE_YEAR" ? fromYear : null,
          toYear: mode === "SINGLE_YEAR" ? (fromYear === 4 ? null : (fromYear ?? 0) + 1) : null,
          totalCount: eligible.length,
          promotedById: session.user.id,
          snapshot,
        },
      });
      await logAudit(session.user.id, "PROMOTE_BATCH", "PromotionBatch", batch.id, {
        session: studentSession,
        count: eligible.length,
      }, tx);

      return { batch, eligible };
    });

    await Promise.all(
      result.eligible.map((student) =>
        Promise.all([
          notify(
            student.user.id,
            "ACCOUNT_PROMOTED",
            "Account promoted",
            "Your library account was promoted.",
          ),
          sendEmail(
            "account-promoted",
            student.user.email,
            "Your library account was promoted.",
          ).catch((error) => console.error("Failed to send promotion email", error)),
        ]),
      ),
    );

    return Response.json(result.batch);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
