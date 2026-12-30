import { describe, expect, it } from "vitest";

import { calculateOverdueFine } from "./loan-policy";

describe("calculateOverdueFine", () => {
  it("returns no fine at or before the grace period", () => {
    const dueDate = new Date("2026-01-01T00:00:00.000Z");
    const returnedAt = new Date("2026-01-02T00:00:00.000Z");

    expect(calculateOverdueFine(returnedAt, dueDate, 1, 5)).toEqual({
      daysOverdue: 0,
      fineAmount: 0,
    });
  });

  it("calculates partial overdue periods using ceiling", () => {
    const dueDate = new Date("2026-01-01T00:00:00.000Z");
    const returnedAt = new Date("2026-01-03T12:00:00.000Z");

    expect(calculateOverdueFine(returnedAt, dueDate, 1, 5)).toEqual({
      daysOverdue: 2,
      fineAmount: 10,
    });
  });
});
