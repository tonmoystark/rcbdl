import { z } from "zod";

import { cuidSchema } from "@/lib/validations/common";

export const promotionPreviewSchema = z.object({
  session: z.string().trim().min(1).max(100),
  mode: z.enum(["FULL", "SINGLE_YEAR"]),
  fromYear: z.number().int().min(1).max(4).optional(),
});

export const promotionExecuteSchema = promotionPreviewSchema.extend({
  graduateFourth: z.boolean(),
  overrideOverdue: z.boolean(),
});

export const promoteStudentSchema = z.object({
  studentId: cuidSchema,
});
