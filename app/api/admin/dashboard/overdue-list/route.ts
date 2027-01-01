export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiErrorResponse } from "@/lib/api-errors";

export async function GET() {
  try {
    await requireRole("ADMIN", "EMPLOYEE");
    const loans = await prisma.loan.findMany({
      where: { status: "OVERDUE" },
      include: {
        student: { include: { user: { select: { name: true, email: true } } } },
        book: { select: { title: true } },
      },
      orderBy: { dueDate: "asc" },
      take: 20,
    });
    return Response.json(loans);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
