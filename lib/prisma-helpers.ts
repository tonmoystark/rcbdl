import "server-only";

import { prisma } from "@/lib/prisma";
import { getLibrarySettings } from "@/lib/library-settings";

export async function getActiveLoanCount(studentId: string) {
  return prisma.loan.count({
    where: {
      studentId,
      status: { in: ["ACTIVE", "OVERDUE"] },
    },
  });
}

export async function getUnpaidFineTotal(studentId: string) {
  const result = await prisma.fine.aggregate({
    where: { studentId, status: "UNPAID" },
    _sum: { amount: true },
  });

  return result._sum.amount ?? 0;
}

export async function canStudentBorrow(studentId: string) {
  const [student, settings, activeLoanCount, unpaidFineTotal] = await Promise.all([
    prisma.studentProfile.findUnique({
      where: { id: studentId },
      select: { status: true, borrowAccess: true, maxLoans: true },
    }),
    getLibrarySettings(),
    getActiveLoanCount(studentId),
    getUnpaidFineTotal(studentId),
  ]);

  if (!student) return false;

  const loanLimit = student.maxLoans ?? settings.maxActiveLoans;
  return (
    student.status === "ACTIVE" &&
    student.borrowAccess &&
    activeLoanCount < loanLimit &&
    unpaidFineTotal <= settings.maxFineBeforeBlock
  );
}

export async function getPaginatedPage(page: number, limit: number) {
  const skip = (page - 1) * limit;
  return { skip, take: limit };
}
