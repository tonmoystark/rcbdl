export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { borrowAccessSchema, userIdSchema } from "@/lib/validations/user.schema";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN", "EMPLOYEE");
    const { id } = userIdSchema.parse(await context.params);
    const parsed = borrowAccessSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid borrow access", parsed.error.flatten());
    }

    const student = await prisma.studentProfile.update({
      where: { id },
      data: { borrowAccess: parsed.data.borrowAccess },
    });
    await logAudit(
      session.user.id,
      "BORROW_ACCESS_TOGGLE",
      "StudentProfile",
      id,
      { borrowAccess: parsed.data.borrowAccess },
    );

    return Response.json(student);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
