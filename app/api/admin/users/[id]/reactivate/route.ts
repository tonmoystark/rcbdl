export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { userIdSchema } from "@/lib/validations/user.schema";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN");
    const { id } = userIdSchema.parse(await context.params);
    const user = await prisma.user.update({
      where: { id },
      data: { banned: false, status: "ACTIVE" },
    });
    await prisma.studentProfile.updateMany({
      where: { userId: id },
      data: { status: "ACTIVE" },
    });
    await logAudit(session.user.id, "USER_REACTIVATE", "User", id, null);
    return Response.json(user);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
