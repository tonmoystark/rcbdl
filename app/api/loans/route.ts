export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { loanListSchema } from "@/lib/validations/loan.schema";

export async function GET(request: Request) {
  try {
    await requireRole("ADMIN", "EMPLOYEE");
    const parsed = loanListSchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid loan filters", parsed.error.flatten());
    }

    const { page, limit, status, studentId, overdue } = parsed.data;
    const where = {
      ...(status ? { status } : {}),
      ...(studentId ? { studentId } : {}),
      ...(overdue ? { status: "OVERDUE" as const } : {}),
    };

    const [loans, total] = await Promise.all([
      prisma.loan.findMany({
        where,
        include: {
          student: { include: { user: true } },
          book: true,
          copy: true,
          fine: true,
        },
        orderBy: { dueDate: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.loan.count({ where }),
    ]);

    return Response.json({
      data: loans,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
