export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireCronSecret } from "@/lib/cron-auth";
import { apiErrorResponse } from "@/lib/api-errors";

export async function GET(request: Request) {
  try {
    await requireCronSecret(request);
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const result = await prisma.borrowRequest.updateMany({
      where: {
        status: "PENDING",
        createdAt: { lt: cutoff },
      },
      data: { status: "EXPIRED" },
    });

    return Response.json({ expiredRequests: result.count });
  } catch (error) {
    console.error("Request expiry cron failed", error);
    return apiErrorResponse(error);
  }
}
