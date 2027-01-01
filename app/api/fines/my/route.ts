export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiErrorResponse } from "@/lib/api-errors";

export async function GET() {
  try {
    const session = await requireRole("STUDENT");
    const fines = await prisma.fine.findMany({
      where: { student: { userId: session.user.id } },
      include: { loan: { include: { book: true } } },
      orderBy: { createdAt: "desc" },
    });

    const totalUnpaid = fines
      .filter((fine) => fine.status === "UNPAID")
      .reduce((total, fine) => total + Number(fine.amount), 0);

    return Response.json({ fines, totalUnpaid });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
