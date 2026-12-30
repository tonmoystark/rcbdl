import { z } from "zod";

import { cuidSchema, isoDateSchema, paginationSchema } from "@/lib/validations/common";

export const createBorrowRequestSchema = z.object({
  bookId: cuidSchema,
  note: z.string().trim().max(500).optional(),
});

export const approveBorrowRequestSchema = z.object({
  dueDate: isoDateSchema,
  copyId: cuidSchema.optional(),
});

export const rejectBorrowRequestSchema = z.object({
  reason: z.string().trim().min(1).max(300),
});

export const requestListSchema = paginationSchema.extend({
  status: z.enum(["PENDING", "APPROVED", "FULFILLED", "REJECTED", "CANCELLED", "EXPIRED"]).optional(),
  year: z.coerce.number().int().min(1).max(4).optional(),
  session: z.string().trim().optional(),
});

export const requestIdSchema = z.object({ id: cuidSchema });
