export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { graduatedListSchema } from "@/lib/validations/purge.schema";

export async function GET(request: Request) {
  try {
    await requireRole("ADMIN");
    const parsed = graduatedListSchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid graduate filters", parsed.error.flatten());
    }

    const graduates = await prisma.studentProfile.findMany({
      where: {
        session: parsed.data.session,
        status: "GRADUATED",
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        loans: {
          where: { status: { in: ["ACTIVE", "OVERDUE"] } },
          select: { id: true, dueDate: true },
        },
        fines: {
          where: { status: "UNPAID" },
          select: { id: true, amount: true },
        },
      },
      orderBy: { graduatedAt: "desc" },
    });

    return Response.json(
      graduates.map((graduate) => ({
        id: graduate.id,
        user: graduate.user,
        roll: graduate.roll,
        session: graduate.session,
        graduatedAt: graduate.graduatedAt,
        activeLoans: graduate.loans,
        unpaidFines: graduate.fines,
        eligibleForPurge:
          graduate.loans.length === 0 && graduate.fines.length === 0,
      })),
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
