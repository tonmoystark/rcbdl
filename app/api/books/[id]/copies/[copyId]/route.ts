export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { bookIdSchema, copyIdSchema } from "@/lib/validations/book.schema";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; copyId: string }> },
) {
  try {
    const session = await requireRole("ADMIN");
    const params = await context.params;
    const { id } = bookIdSchema.parse(params);
    const { copyId } = copyIdSchema.parse(params);

    const copy = await prisma.bookCopy.findFirst({
      where: { id: copyId, bookId: id },
    });

    if (!copy) throw apiError("NOT_FOUND", "Book copy not found");
    if (copy.status === "ISSUED" || copy.status === "RESERVED") {
      throw apiError("CONFLICT", "Issued or reserved copies cannot be deleted");
    }

    await prisma.$transaction(async (tx) => {
      await tx.bookCopy.delete({ where: { id: copyId } });
      await tx.book.update({
        where: { id },
        data: { totalCopies: { decrement: 1 } },
      });
      await logAudit(session.user.id, "COPY_DELETE", "BookCopy", copyId, {
        bookId: id,
      }, tx);
    });

    return new Response(null, { status: 204 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
