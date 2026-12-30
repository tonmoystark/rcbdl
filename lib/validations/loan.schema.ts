import { z } from "zod";

import { cuidSchema, paginationSchema } from "@/lib/validations/common";

export const loanConditionSchema = z.enum(["good", "fair", "poor", "lost"]);

export const returnLoanSchema = z.object({
  condition: loanConditionSchema,
});

export const extendLoanSchema = z.object({
  days: z.number().int().positive(),
});

export const lostLoanSchema = z.object({
  replacementCost: z.number().nonnegative().optional(),
});

export const loanListSchema = paginationSchema.extend({
  status: z.enum(["ACTIVE", "RETURNED", "OVERDUE", "LOST"]).optional(),
  studentId: cuidSchema.optional(),
  overdue: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
});

export const loanIdSchema = z.object({ id: cuidSchema });
