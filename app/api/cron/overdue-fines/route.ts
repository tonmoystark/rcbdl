export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireCronSecret } from "@/lib/cron-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { notify } from "@/lib/notifications";
import { sendEmail } from "@/lib/email";

export async function GET(request: Request) {
  try {
    await requireCronSecret(request);
    const overdueLoans = await prisma.loan.findMany({
      where: { status: "OVERDUE" },
      include: { student: { include: { user: true } }, book: true },
    });

    await Promise.all(
      overdueLoans.map((loan) =>
        notify(
          loan.student.userId,
          "BOOK_OVERDUE",
          "Overdue loan reminder",
          `"${loan.book.title}" remains overdue.`,
        ).then(() =>
          sendEmail(
            "overdue",
            loan.student.user.email,
            `"${loan.book.title}" remains overdue.`,
          ),
        ),
      ),
    );

    return Response.json({ remindedLoans: overdueLoans.length });
  } catch (error) {
    console.error("Overdue fine reminder cron failed", error);
    return apiErrorResponse(error);
  }
}
