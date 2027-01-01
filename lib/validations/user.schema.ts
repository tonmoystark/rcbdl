import { z } from "zod";

import { cuidSchema, paginationSchema } from "@/lib/validations/common";

export const studentCreateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.email(),
  roll: z.string().trim().min(1).max(100),
  session: z.string().trim().min(1).max(100),
  academicYear: z.number().int().min(1).max(4),
  phone: z.string().trim().max(30).optional(),
  guardianPhone: z.string().trim().max(30).optional(),
});

export const employeeCreateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.email(),
  phone: z.string().trim().max(30).optional(),
  designation: z.string().trim().max(100).optional(),
});

export const studentUpdateSchema = z.object({
  roll: z.string().trim().min(1).max(100).optional(),
  session: z.string().trim().min(1).max(100).optional(),
  academicYear: z.number().int().min(1).max(4).optional(),
  phone: z.string().trim().max(30).optional(),
  guardianPhone: z.string().trim().max(30).optional(),
});

export const studentListSchema = paginationSchema.extend({
  session: z.string().trim().optional(),
  academicYear: z.coerce.number().int().min(1).max(4).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "GRADUATED"]).optional(),
  search: z.string().trim().optional(),
});

export const employeeListSchema = paginationSchema.extend({
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
  search: z.string().trim().optional(),
});

export const borrowAccessSchema = z.object({
  borrowAccess: z.boolean(),
});

export const userIdSchema = z.object({ id: cuidSchema });
