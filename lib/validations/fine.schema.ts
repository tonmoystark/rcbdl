import { z } from "zod";

import { cuidSchema, paginationSchema } from "@/lib/validations/common";

export const fineListSchema = paginationSchema.extend({
  status: z.enum(["UNPAID", "PAID", "WAIVED"]).optional(),
  studentId: cuidSchema.optional(),
});

export const waiveFineSchema = z.object({
  waivedReason: z.string().trim().min(1).max(300),
});

export const fineIdSchema = z.object({ id: cuidSchema });
