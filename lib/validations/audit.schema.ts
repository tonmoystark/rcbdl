import { z } from "zod";

import { cuidSchema, isoDateSchema, paginationSchema } from "@/lib/validations/common";

export const auditListSchema = paginationSchema.extend({
  actorId: cuidSchema.optional(),
  action: z.string().trim().min(1).max(100).optional(),
  entityType: z.string().trim().min(1).max(100).optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
}).refine(
  ({ from, to }) => !from || !to || new Date(from) <= new Date(to),
  {
    message: "from must not be later than to",
    path: ["from"],
  },
);
