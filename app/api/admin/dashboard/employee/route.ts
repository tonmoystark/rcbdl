export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiErrorResponse } from "@/lib/api-errors";

export async function GET() {
  try {
    await requireRole("EMPLOYEE", "ADMIN");
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfTomorrow = new Date(startOfToday);
    startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

    const [pendingRequests, overdueLoans, todayReturns] = await Promise.all([
      prisma.borrowRequest.count({ where: { status: "PENDING" } }),
      prisma.loan.findMany({
        where: { status: "OVERDUE" },
        include: {
          student: { include: { user: { select: { name: true, email: true } } } },
          book: { select: { title: true } },
        },
        orderBy: { dueDate: "asc" },
      }),
      prisma.loan.count({
        where: {
          status: "RETURNED",
          returnedAt: { gte: startOfToday, lt: startOfTomorrow },
        },
      }),
    ]);

    return Response.json({
      pendingRequests,
      overdueLoans,
      todayReturns,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
