export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { promotionPreviewSchema } from "@/lib/validations/promotion.schema";

export async function POST(request: Request) {
  try {
    await requireRole("ADMIN");
    const parsed = promotionPreviewSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid promotion preview", parsed.error.flatten());
    }

    const where = {
      session: parsed.data.session,
      status: "ACTIVE" as const,
      ...(parsed.data.mode === "SINGLE_YEAR" && parsed.data.fromYear
        ? { academicYear: parsed.data.fromYear }
        : {}),
    };

    const students = await prisma.studentProfile.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
        loans: { where: { status: { in: ["ACTIVE", "OVERDUE"] } }, select: { id: true } },
        fines: { where: { status: "UNPAID" }, select: { id: true } },
      },
    });

    const transitions = students.reduce(
      (counts, student) => {
        const key = student.academicYear === 4 ? "4_TO_GRADUATED" : `${student.academicYear}_TO_${student.academicYear + 1}`;
        counts[key] = (counts[key] ?? 0) + 1;
        return counts;
      },
      {} as Record<string, number>,
    );
    const blocked = students
      .filter((student) => student.loans.length > 0 || student.fines.length > 0)
      .map((student) => ({
        id: student.id,
        name: student.user.name,
        email: student.user.email,
        academicYear: student.academicYear,
        activeLoans: student.loans.length,
        unpaidFines: student.fines.length,
      }));

    return Response.json({
      count: students.length,
      transitions,
      blocked,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
