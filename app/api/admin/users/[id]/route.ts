export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { userIdSchema } from "@/lib/validations/user.schema";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN");
    const { id } = userIdSchema.parse(await context.params);
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw apiError("NOT_FOUND", "User not found");

    await prisma.$transaction(async (tx) => {
      await tx.user.delete({ where: { id } });
      await logAudit(session.user.id, "USER_DELETE", "User", id, {
        email: user.email,
      }, tx);
    });

    return new Response(null, { status: 204 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
