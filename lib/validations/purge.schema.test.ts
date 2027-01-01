import { describe, expect, it } from "vitest";

import { graduatedPurgeSchema } from "./purge.schema";

describe("graduated purge schema", () => {
  it("requires exact typed confirmation for deletion", () => {
    expect(
      graduatedPurgeSchema.safeParse({
        session: "2023-2024",
        dryRun: false,
        confirmText: "PURGE 2023-2024",
      }).success,
    ).toBe(true);
    expect(
      graduatedPurgeSchema.safeParse({
        session: "2023-2024",
        dryRun: false,
        confirmText: "delete",
      }).success,
    ).toBe(false);
  });

  it("allows a dry run without typed confirmation", () => {
    expect(
      graduatedPurgeSchema.safeParse({
        session: "2023-2024",
        dryRun: true,
        confirmText: "",
      }).success,
    ).toBe(true);
  });
});
