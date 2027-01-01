export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { studentUpdateSchema, userIdSchema } from "@/lib/validations/user.schema";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole("ADMIN");
    const { id } = userIdSchema.parse(await context.params);
    const student = await prisma.studentProfile.findUnique({
      where: { id },
      include: { user: true, loans: true, fines: true },
    });
    if (!student) throw apiError("NOT_FOUND", "Student not found");
    return Response.json(student);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN");
    const { id } = userIdSchema.parse(await context.params);
    const parsed = studentUpdateSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid student", parsed.error.flatten());
    }

    const student = await prisma.$transaction(async (tx) => {
      const updated = await tx.studentProfile.update({
        where: { id },
        data: parsed.data,
      });
      await logAudit(session.user.id, "STUDENT_UPDATE", "StudentProfile", id, parsed.data, tx);
      return updated;
    });

    return Response.json(student);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
