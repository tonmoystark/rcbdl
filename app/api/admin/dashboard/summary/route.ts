export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiErrorResponse } from "@/lib/api-errors";

export async function GET() {
  try {
    await requireRole("ADMIN", "EMPLOYEE");
    const [
      books,
      copies,
      availableCopies,
      activeLoans,
      overdueLoans,
      pendingRequests,
      unpaidFines,
    ] = await Promise.all([
      prisma.book.count(),
      prisma.bookCopy.count(),
      prisma.bookCopy.count({ where: { status: "AVAILABLE" } }),
      prisma.loan.count({ where: { status: "ACTIVE" } }),
      prisma.loan.count({ where: { status: "OVERDUE" } }),
      prisma.borrowRequest.count({ where: { status: "PENDING" } }),
      prisma.fine.aggregate({
        where: { status: "UNPAID" },
        _sum: { amount: true },
      }),
    ]);

    return Response.json({
      books,
      copies,
      availableCopies,
      activeLoans,
      overdueLoans,
      pendingRequests,
      unpaidFines: Number(unpaidFines._sum.amount ?? 0),
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
