export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiErrorResponse } from "@/lib/api-errors";

export async function GET() {
  try {
    const session = await requireRole("STUDENT");
    const student = await prisma.studentProfile.findUnique({
      where: { userId: session.user.id },
    });

    const requests = await prisma.borrowRequest.findMany({
      where: { studentId: student?.id },
      include: { book: true, loan: true },
      orderBy: { createdAt: "desc" },
    });

    return Response.json(requests);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
