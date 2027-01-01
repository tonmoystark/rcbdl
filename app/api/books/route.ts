export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/app/generated/prisma/client";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { bookListSchema, createBookSchema } from "@/lib/validations/book.schema";

export async function GET(request: Request) {
  try {
    const session = await requireRole("ADMIN", "EMPLOYEE", "STUDENT");
    const parsed = bookListSchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );

    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid book filters", parsed.error.flatten());
    }

    const { page, limit, search, year, category, availability } = parsed.data;
    let studentYear: number | undefined;

    if (session.user.role === "STUDENT") {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: session.user.id },
        select: { academicYear: true },
      });
      studentYear = profile?.academicYear;
    }

    const where: Prisma.BookWhereInput = {
      ...(search
        ? { OR: [{ title: { contains: search, mode: "insensitive" as const } }, { author: { contains: search, mode: "insensitive" as const } }] }
        : {}),
      ...(category ? { category } : {}),
      ...(year ? { allowedYears: { has: year } } : {}),
      ...(studentYear ? { allowedYears: { has: studentYear } } : {}),
      ...(availability
        ? availability === "available"
          ? { copies: { some: { status: "AVAILABLE" as const } } }
          : { copies: { none: { status: "AVAILABLE" } } }
        : {}),
    };

    const [books, total] = await Promise.all([
      prisma.book.findMany({
        where,
        include: {
          copies: { select: { status: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.book.count({ where }),
    ]);

    const data = books.map((book) => ({
      ...book,
      availableCopies: book.copies.filter((copy) => copy.status === "AVAILABLE").length,
      copies: undefined,
    }));

    return Response.json({
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole("ADMIN");
    const parsed = createBookSchema.safeParse(await request.json());

    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid book", parsed.error.flatten());
    }

    const { copies, ...bookData } = parsed.data;
    const book = await prisma.$transaction(async (tx) => {
      const created = await tx.book.create({
        data: {
          ...bookData,
          totalCopies: copies?.length ?? 0,
          ...(copies?.length
            ? { copies: { create: copies } }
            : {}),
        },
        include: { copies: true },
      });

      await logAudit(
        session.user.id,
        "BOOK_CREATE",
        "Book",
        created.id,
        { title: created.title, copyCount: copies?.length ?? 0 },
        tx,
      );
      return created;
    });

    return Response.json(book, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
