export function calculateOverdueFine(
  returnedAt: Date,
  dueDate: Date,
  gracePeriodDays: number,
  finePerDay: number,
) {
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  const daysOverdue = Math.max(
    0,
    Math.ceil((returnedAt.getTime() - dueDate.getTime()) / millisecondsPerDay) -
      gracePeriodDays,
  );

  return {
    daysOverdue,
    fineAmount: daysOverdue * finePerDay,
  };
}
