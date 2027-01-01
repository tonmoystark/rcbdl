export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { userIdSchema } from "@/lib/validations/user.schema";
import { notify } from "@/lib/notifications";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN");
    const { id } = userIdSchema.parse(await context.params);
    const user = await prisma.user.update({
      where: { id },
      data: { banned: true, status: "SUSPENDED" },
    });

    await prisma.studentProfile.updateMany({
      where: { userId: id },
      data: { status: "SUSPENDED" },
    });
    await logAudit(session.user.id, "USER_SUSPEND", "User", id, null);
    await notify(
      user.id,
      "ACCOUNT_SUSPENDED",
      "Account suspended",
      "Your library account was suspended.",
    );
    await sendEmail("account-suspended", user.email, "Your library account was suspended.");

    return Response.json(user);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
