export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { bookIdSchema, bookCopySchema } from "@/lib/validations/book.schema";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireRole("ADMIN");
    const { id } = bookIdSchema.parse(await context.params);
    const parsed = bookCopySchema.safeParse(await request.json());

    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid book copy", parsed.error.flatten());
    }

    const copy = await prisma.$transaction(async (tx) => {
      const created = await tx.bookCopy.create({
        data: { ...parsed.data, bookId: id },
      });
      await tx.book.update({
        where: { id },
        data: { totalCopies: { increment: 1 } },
      });
      await logAudit(session.user.id, "COPY_ADD", "BookCopy", created.id, {
        bookId: id,
        accessionNo: created.accessionNo,
      }, tx);
      return created;
    });

    return Response.json(copy, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
