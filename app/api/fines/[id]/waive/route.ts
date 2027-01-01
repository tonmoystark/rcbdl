export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { fineIdSchema, waiveFineSchema } from "@/lib/validations/fine.schema";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole("ADMIN");
    const { id } = fineIdSchema.parse(await context.params);
    const parsed = waiveFineSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid waiver", parsed.error.flatten());
    }

    const fine = await prisma.$transaction(async (tx) => {
      const current = await tx.fine.findUnique({ where: { id } });
      if (!current) throw apiError("NOT_FOUND", "Fine not found");
      if (current.status === "WAIVED") {
        throw apiError("CONFLICT", "Fine is already waived");
      }
      if (current.status === "PAID") {
        throw apiError("CONFLICT", "A paid fine cannot be waived");
      }

      const updated = await tx.fine.update({
        where: { id },
        data: {
          status: "WAIVED",
          waivedReason: parsed.data.waivedReason,
        },
      });
      await logAudit(session.user.id, "FINE_WAIVE", "Fine", id, {
        reason: parsed.data.waivedReason,
      }, tx);
      return updated;
    });

    return Response.json(fine);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
