export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { notificationIdSchema } from "@/lib/validations/notification.schema";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN", "EMPLOYEE", "STUDENT");
    const { id } = notificationIdSchema.parse(await context.params);
    const notification = await prisma.notification.findUnique({ where: { id } });
    if (!notification) throw apiError("NOT_FOUND", "Notification not found");
    if (notification.userId !== session.user.id) {
      throw apiError("FORBIDDEN", "You cannot read this notification");
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { readAt: new Date() },
    });
    return Response.json(updated);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
