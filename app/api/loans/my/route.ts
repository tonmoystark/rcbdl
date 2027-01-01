export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiErrorResponse } from "@/lib/api-errors";

export async function GET() {
  try {
    const session = await requireRole("STUDENT");
    const loans = await prisma.loan.findMany({
      where: { student: { userId: session.user.id } },
      include: { book: true, copy: true, fine: true },
      orderBy: { createdAt: "desc" },
    });
    return Response.json(loans);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
