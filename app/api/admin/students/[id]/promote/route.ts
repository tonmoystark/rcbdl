export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { notify } from "@/lib/notifications";
import { userIdSchema } from "@/lib/validations/user.schema";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN");
    const { id } = userIdSchema.parse(await context.params);
    const student = await prisma.studentProfile.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!student) throw apiError("NOT_FOUND", "Student not found");
    if (student.status !== "ACTIVE") {
      throw apiError("POLICY_VIOLATION", "Only active students can be promoted");
    }

    const updated = await prisma.$transaction(async (tx) => {
      const profile = await tx.studentProfile.update({
        where: { id },
        data:
          student.academicYear === 4
            ? {
                status: "GRADUATED",
                graduatedAt: new Date(),
                borrowAccess: false,
              }
            : {
                academicYear: student.academicYear + 1,
                promotedAt: new Date(),
              },
      });
      await logAudit(session.user.id, "PROMOTE_SINGLE", "StudentProfile", id, {
        oldYear: student.academicYear,
        newYear: profile.academicYear,
      }, tx);
      return profile;
    });

    await notify(
      student.user.id,
      "ACCOUNT_PROMOTED",
      "Account promoted",
      "Your library account was promoted.",
    );
    await sendEmail(
      "account-promoted",
      student.user.email,
      "Your library account was promoted.",
    ).catch((error) => console.error("Failed to send promotion email", error));

    return Response.json(updated);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
