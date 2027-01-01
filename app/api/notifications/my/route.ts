export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { notificationListSchema } from "@/lib/validations/notification.schema";

export async function GET(request: Request) {
  try {
    const session = await requireRole("ADMIN", "EMPLOYEE", "STUDENT");
    const parsed = notificationListSchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid notification filters", parsed.error.flatten());
    }

    const { page, limit, unread } = parsed.data;
    const where = {
      userId: session.user.id,
      ...(unread ? { readAt: null } : {}),
    };

    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.notification.count({ where }),
    ]);

    return Response.json({
      data: notifications,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
