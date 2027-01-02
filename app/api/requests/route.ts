export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import {
  createBorrowRequestSchema,
  requestListSchema,
} from "@/lib/validations/request.schema";

export async function GET(request: Request) {
  try {
    await requireRole("ADMIN", "EMPLOYEE");
    const parsed = requestListSchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid request filters", parsed.error.flatten());
    }

    const { page, limit, status, year, session } = parsed.data;
    const where = {
      ...(status ? { status } : {}),
      ...(year ? { student: { academicYear: year } } : {}),
      ...(session ? { student: { session } } : {}),
    };

    const [requests, total] = await Promise.all([
      prisma.borrowRequest.findMany({
        where,
        include: { student: { include: { user: true } }, book: true },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.borrowRequest.count({ where }),
    ]);

    return Response.json({
      data: requests,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole("STUDENT");
    const parsed = createBorrowRequestSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid borrow request", parsed.error.flatten());
    }

    const result = await prisma.$transaction(async (tx) => {
      const student = await tx.studentProfile.findUnique({
        where: { userId: session.user.id },
      });
      if (!student || student.status !== "ACTIVE" || !student.borrowAccess) {
        throw apiError("POLICY_VIOLATION", "Borrowing is currently blocked");
      }

      const book = await tx.book.findUnique({
        where: { id: parsed.data.bookId },
        include: { copies: { where: { status: "AVAILABLE" } } },
      });
      if (!book) throw apiError("NOT_FOUND", "Book not found");
      if (!book.allowedYears.includes(student.academicYear)) {
        throw apiError("POLICY_VIOLATION", "Book is not available to your academic year");
      }

      const [settings, activeLoans, unpaidFineTotal, duplicate] = await Promise.all([
        tx.librarySettings.upsert({
          where: { id: 1 },
          update: {},
          create: { id: 1 },
        }),
        tx.loan.count({
          where: {
            studentId: student.id,
            status: { in: ["ACTIVE", "OVERDUE"] },
          },
        }),
        tx.fine.aggregate({
          where: { studentId: student.id, status: "UNPAID" },
          _sum: { amount: true },
        }),
        tx.borrowRequest.findFirst({
          where: {
            studentId: student.id,
            bookId: book.id,
            status: "PENDING",
          },
        }),
      ]);

      const loanLimit = student.maxLoans ?? settings.maxActiveLoans;
      if (activeLoans >= loanLimit) {
        throw apiError("POLICY_VIOLATION", "Active loan limit reached");
      }
      if (
        (unpaidFineTotal._sum.amount?.greaterThan(
          settings.maxFineBeforeBlock,
        ) ?? false)
      ) {
        throw apiError("POLICY_VIOLATION", "Unpaid fine limit reached");
      }
      if (book.copies.length === 0) {
        throw apiError("CONFLICT", "No available copy");
      }
      if (duplicate) {
        throw apiError("CONFLICT", "A pending request for this book already exists");
      }

      const created = await tx.borrowRequest.create({
        data: {
          studentId: student.id,
          bookId: book.id,
          note: parsed.data.note,
        },
      });
      await logAudit(
        session.user.id,
        "REQUEST_CREATE",
        "BorrowRequest",
        created.id,
        { bookId: book.id },
        tx,
      );
      return created;
    });

    return Response.json(result, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
