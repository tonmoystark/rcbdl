export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiErrorResponse } from "@/lib/api-errors";

export async function GET() {
  try {
    await requireRole("ADMIN");
    const batches = await prisma.promotionBatch.findMany({
      orderBy: { promotedAt: "desc" },
    });
    return Response.json(batches);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
