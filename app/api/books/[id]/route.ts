export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { bookIdSchema, updateBookSchema } from "@/lib/validations/book.schema";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireRole("ADMIN", "EMPLOYEE", "STUDENT");
    const { id } = bookIdSchema.parse((await context.params));
    const book = await prisma.book.findUnique({
      where: { id },
      include: { copies: true },
    });

    if (!book) throw apiError("NOT_FOUND", "Book not found");

    if (session.user.role === "STUDENT") {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: session.user.id },
        select: { academicYear: true },
      });
      if (!profile || !book.allowedYears.includes(profile.academicYear)) {
        throw apiError("FORBIDDEN", "This book is not available to your academic year");
      }
    }

    return Response.json(book);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireRole("ADMIN");
    const { id } = bookIdSchema.parse(await context.params);
    const parsed = updateBookSchema.safeParse(await request.json());

    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid book", parsed.error.flatten());
    }

    const { copies: _copies, ...bookUpdate } = parsed.data;
    void _copies;
    const book = await prisma.$transaction(async (tx) => {
      const updated = await tx.book.update({
        where: { id },
        data: bookUpdate,
      });
      await logAudit(session.user.id, "BOOK_UPDATE", "Book", id, parsed.data, tx);
      return updated;
    });

    return Response.json(book);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireRole("ADMIN");
    const { id } = bookIdSchema.parse(await context.params);

    const activeLoans = await prisma.loan.count({
      where: { bookId: id, status: { in: ["ACTIVE", "OVERDUE"] } },
    });
    if (activeLoans > 0) {
      throw apiError("CONFLICT", "Book cannot be deleted while active loans exist");
    }

    await prisma.$transaction(async (tx) => {
      await tx.book.delete({ where: { id } });
      await logAudit(session.user.id, "BOOK_DELETE", "Book", id, null, tx);
    });

    return new Response(null, { status: 204 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
