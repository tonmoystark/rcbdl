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
            issuedAt: {
              ...(parsed.data.from ? { gte: new Date(parsed.data.from) } : {}),
              ...(parsed.data.to ? { lte: new Date(parsed.data.to) } : {}),
            },
          }
        : {}),
    };

    const rows = await prisma.loan.groupBy({
      by: ["studentId"],
      where,
      _count: { id: true },
    });
    const studentIds = rows.map((row) => row.studentId);
    const students = await prisma.studentProfile.findMany({
      where: { id: { in: studentIds } },
      select: { id: true, academicYear: true },
    });
    const yearByStudent = new Map(students.map((student) => [student.id, student.academicYear]));
    const result = rows.reduce(
      (totals, row) => {
        const year = yearByStudent.get(row.studentId);
        if (year) totals[year] = (totals[year] ?? 0) + row._count.id;
        return totals;
      },
      {} as Record<number, number>,
    );

    return Response.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
