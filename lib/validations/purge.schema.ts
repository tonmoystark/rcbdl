import { z } from "zod";

export const graduatedPurgeSchema = z
  .object({
    session: z.string().trim().min(1).max(100),
    dryRun: z.boolean(),
    confirmText: z.string().trim(),
  })
  .refine(
    ({ dryRun, session, confirmText }) =>
      dryRun || confirmText === `PURGE ${session}`,
    {
      message: 'Confirmation must equal "PURGE <session>"',
      path: ["confirmText"],
    },
  );

export const graduatedListSchema = z.object({
  session: z.string().trim().min(1).max(100),
});
