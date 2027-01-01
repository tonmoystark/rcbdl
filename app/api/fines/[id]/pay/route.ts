export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { fineIdSchema } from "@/lib/validations/fine.schema";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN", "EMPLOYEE");
    const { id } = fineIdSchema.parse(await context.params);

    const fine = await prisma.$transaction(async (tx) => {
      const current = await tx.fine.findUnique({ where: { id } });
      if (!current) throw apiError("NOT_FOUND", "Fine not found");
      if (current.status === "PAID") {
        throw apiError("CONFLICT", "Fine is already paid");
      }
      if (current.status === "WAIVED") {
        throw apiError("CONFLICT", "A waived fine cannot be paid");
      }

      const updated = await tx.fine.update({
        where: { id },
        data: {
          status: "PAID",
          paidAt: new Date(),
          recordedById: session.user.id,
        },
      });
      await logAudit(session.user.id, "FINE_PAY", "Fine", id, {
        amount: current.amount,
      }, tx);
      return updated;
    });

    return Response.json(fine);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
