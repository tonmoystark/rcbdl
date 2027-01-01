export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireCronSecret } from "@/lib/cron-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { notify } from "@/lib/notifications";
import { sendEmail } from "@/lib/email";

const millisecondsPerDay = 24 * 60 * 60 * 1000;

export async function GET(request: Request) {
  try {
    await requireCronSecret(request);
    const now = new Date();
    const dueSoonStart = new Date(now.getTime() + 3 * millisecondsPerDay);
    const dueSoonEnd = new Date(dueSoonStart.getTime() + millisecondsPerDay);
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const startOfTomorrow = new Date(startOfToday);
    startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

    const [dueSoon, dueToday, overdue] = await Promise.all([
      prisma.loan.findMany({
        where: {
          status: "ACTIVE",
          dueDate: { gte: dueSoonStart, lt: dueSoonEnd },
        },
        include: { student: { include: { user: true } }, book: true },
      }),
      prisma.loan.findMany({
        where: {
          status: "ACTIVE",
          dueDate: { gte: startOfToday, lt: startOfTomorrow },
        },
        include: { student: { include: { user: true } }, book: true },
      }),
      prisma.loan.findMany({
        where: {
          status: { in: ["ACTIVE", "OVERDUE"] },
          dueDate: { lt: now },
        },
        include: { student: { include: { user: true } }, book: true },
      }),
    ]);

    await prisma.loan.updateMany({
      where: { id: { in: overdue.map((loan) => loan.id) }, status: "ACTIVE" },
      data: { status: "OVERDUE" },
    });

    await Promise.all([
      ...dueSoon.map((loan) =>
        notify(
          loan.student.userId,
          "BOOK_DUE_SOON",
          "Book due soon",
          `"${loan.book.title}" is due on ${loan.dueDate.toISOString()}.`,
        ).then(() =>
          sendEmail(
            "due-soon",
            loan.student.user.email,
            `"${loan.book.title}" is due on ${loan.dueDate.toISOString()}.`,
          ),
        ),
      ),
      ...dueToday.map((loan) =>
        notify(
          loan.student.userId,
          "BOOK_DUE_SOON",
          "Book due today",
          `"${loan.book.title}" is due today.`,
        ).then(() =>
          sendEmail(
            "due-soon",
            loan.student.user.email,
            `"${loan.book.title}" is due today.`,
          ),
        ),
      ),
      ...overdue.map((loan) =>
        notify(
          loan.student.userId,
          "BOOK_OVERDUE",
          "Book overdue",
          `"${loan.book.title}" is overdue.`,
        ).then(() =>
          sendEmail(
            "overdue",
            loan.student.user.email,
            `"${loan.book.title}" is overdue.`,
          ),
        ),
      ),
    ]);

    return Response.json({
      dueSoon: dueSoon.length,
      dueToday: dueToday.length,
      overdue: overdue.length,
    });
  } catch (error) {
    console.error("Cron reminder job failed", error);
    return apiErrorResponse(error);
  }
}
