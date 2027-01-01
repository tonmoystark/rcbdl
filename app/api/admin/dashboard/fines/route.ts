export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { dashboardRangeSchema } from "@/lib/validations/dashboard.schema";

export async function GET(request: Request) {
  try {
    await requireRole("ADMIN");
    const parsed = dashboardRangeSchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid date range", parsed.error.flatten());
    }

    const where = {
      ...((parsed.data.from || parsed.data.to)
        ? {
            createdAt: {
              ...(parsed.data.from ? { gte: new Date(parsed.data.from) } : {}),
              ...(parsed.data.to ? { lte: new Date(parsed.data.to) } : {}),
            },
          }
        : {}),
    };
    const [paid, unpaid, waived] = await Promise.all([
      prisma.fine.aggregate({ where: { ...where, status: "PAID" }, _sum: { amount: true } }),
      prisma.fine.aggregate({ where: { ...where, status: "UNPAID" }, _sum: { amount: true } }),
      prisma.fine.aggregate({ where: { ...where, status: "WAIVED" }, _sum: { amount: true } }),
    ]);

    return Response.json({
      collected: Number(paid._sum.amount ?? 0),
      unpaid: Number(unpaid._sum.amount ?? 0),
      waived: Number(waived._sum.amount ?? 0),
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
