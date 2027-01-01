export const dynamic = "force-dynamic";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { auth } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { logAudit } from "@/lib/audit";
import { userIdSchema } from "@/lib/validations/user.schema";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN");
    const { id } = userIdSchema.parse(await context.params);
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw apiError("NOT_FOUND", "User not found");

    const password = randomBytes(18).toString("base64url");
    await auth.api.setUserPassword({
      headers: await headers(),
      body: { userId: id, newPassword: password },
    });
    await prisma.user.update({
      where: { id },
      data: { mustChangePassword: true },
    });
    await sendEmail("credentials", user.email, `Temporary password: ${password}`);
    await logAudit(session.user.id, "USER_RESET_PASSWORD", "User", id, null);

    return Response.json({ success: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
