import { describe, expect, it } from "vitest";

import { promotionExecuteSchema, promotionPreviewSchema } from "./promotion.schema";

describe("promotion schemas", () => {
  it("requires fromYear for single-year promotion", () => {
    expect(
      promotionPreviewSchema.safeParse({
        session: "2023-2024",
        mode: "SINGLE_YEAR",
      }).success,
    ).toBe(false);
  });

  it("accepts a complete single-year promotion", () => {
    expect(
      promotionExecuteSchema.safeParse({
        session: "2023-2024",
        mode: "SINGLE_YEAR",
        fromYear: 2,
        graduateFourth: false,
        overrideOverdue: false,
      }).success,
    ).toBe(true);
  });
});
