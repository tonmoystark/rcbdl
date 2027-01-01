export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { topBooksSchema } from "@/lib/validations/dashboard.schema";

export async function GET(request: Request) {
  try {
    await requireRole("ADMIN");
    const parsed = topBooksSchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid limit", parsed.error.flatten());
    }

    const grouped = await prisma.loan.groupBy({
      by: ["bookId"],
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: parsed.data.limit,
    });
    const books = await prisma.book.findMany({
      where: { id: { in: grouped.map((row) => row.bookId) } },
      select: { id: true, title: true, author: true },
    });
    const bookById = new Map(books.map((book) => [book.id, book]));
    const result = grouped.map((row) => ({
      ...bookById.get(row.bookId),
      borrowCount: row._count.id,
    }));

    return Response.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
