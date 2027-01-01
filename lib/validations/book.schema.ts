import { z } from "zod";

import { cuidSchema, paginationSchema } from "@/lib/validations/common";

export const bookYearSchema = z.number().int().min(1).max(4);

export const createBookSchema = z.object({
  title: z.string().trim().min(1).max(300),
  author: z.string().trim().min(1).max(200),
  isbn: z.string().trim().max(255).optional(),
  publisher: z.string().trim().max(255).optional(),
  edition: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  description: z.string().trim().optional(),
  coverImage: z.url().optional(),
  allowedYears: z.array(bookYearSchema).min(1),
  copies: z.array(z.object({
    accessionNo: z.string().trim().min(1).max(100),
    barcode: z.string().trim().max(100).optional(),
  })).optional(),
});

export const updateBookSchema = createBookSchema.partial();

export const bookListSchema = paginationSchema.extend({
  search: z.string().trim().optional(),
  year: z.coerce.number().int().min(1).max(4).optional(),
  category: z.string().trim().optional(),
  availability: z.enum(["available", "unavailable"]).optional(),
});

export const bookCopySchema = z.object({
  accessionNo: z.string().trim().min(1).max(100),
  barcode: z.string().trim().max(100).optional(),
  condition: z.enum(["good", "fair", "poor"]).optional(),
});

export const coverUploadSchema = z.object({
  folder: z.literal("bangla-library/covers").optional(),
});

export const bookIdSchema = z.object({ id: cuidSchema });
export const copyIdSchema = z.object({ copyId: cuidSchema });
