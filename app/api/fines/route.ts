export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { fineListSchema } from "@/lib/validations/fine.schema";

export async function GET(request: Request) {
  try {
    await requireRole("ADMIN", "EMPLOYEE");
    const parsed = fineListSchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid fine filters", parsed.error.flatten());
    }

    const { page, limit, status, studentId } = parsed.data;
    const where = {
      ...(status ? { status } : {}),
      ...(studentId ? { studentId } : {}),
    };

    const [fines, total] = await Promise.all([
      prisma.fine.findMany({
        where,
        include: {
          student: { include: { user: true } },
          loan: { include: { book: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.fine.count({ where }),
    ]);

    return Response.json({
      data: fines,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
