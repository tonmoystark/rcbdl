import { z } from "zod";

export const librarySettingsSchema = z.object({
  maxLoanDays: z.number().int().min(1).max(60),
  maxActiveLoans: z.number().int().positive(),
  finePerDay: z.number().min(0).max(1000),
  maxFineBeforeBlock: z.number().nonnegative(),
  gracePeriodDays: z.number().int().nonnegative(),
  maxExtensions: z.number().int().nonnegative(),
  extensionDays: z.number().int().positive(),
  lostBookFine: z.number().nonnegative(),
});

export const updateLibrarySettingsSchema = librarySettingsSchema.partial().refine(
  (settings) => Object.keys(settings).length > 0,
  { message: "At least one setting must be provided" },
);
