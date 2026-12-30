import { z } from "zod";

export const cuidSchema = z.string().trim().min(1).max(255);

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const isoDateSchema = z.string().datetime({ offset: true });

export const positiveIntegerSchema = z.number().int().positive();
