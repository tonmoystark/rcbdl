import { z } from "zod";

import { isoDateSchema } from "@/lib/validations/common";

export const dashboardRangeSchema = z
  .object({
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
  })
  .refine(
    ({ from, to }) => !from || !to || new Date(from) <= new Date(to),
    { message: "from must not be later than to", path: ["from"] },
  );

export const topBooksSchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(5),
});
