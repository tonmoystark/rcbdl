import { z } from "zod";

import { cuidSchema, paginationSchema } from "@/lib/validations/common";

export const notificationListSchema = paginationSchema.extend({
  unread: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
});

export const notificationIdSchema = z.object({ id: cuidSchema });
