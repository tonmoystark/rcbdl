export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiErrorResponse } from "@/lib/api-errors";

export async function GET() {
  try {
    await requireRole("ADMIN");
    const loanCounts = await prisma.loan.groupBy({
      by: ["bookId"],
      _count: { id: true },
    });
    const books = await prisma.book.findMany({
      where: { id: { in: loanCounts.map((row) => row.bookId) } },
      select: { id: true, category: true },
    });
    const categoryByBook = new Map(
      books.map((book) => [book.id, book.category ?? "Uncategorized"]),
    );
    const totals = loanCounts.reduce(
      (counts, row) => {
        const category = categoryByBook.get(row.bookId) ?? "Uncategorized";
        counts[category] = (counts[category] ?? 0) + row._count.id;
        return counts;
      },
      {} as Record<string, number>,
    );

    return Response.json(
      Object.entries(totals).map(([category, count]) => ({ category, count })),
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
