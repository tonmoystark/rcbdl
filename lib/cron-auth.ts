import "server-only";

import { apiError } from "@/lib/api-errors";
import { getEnv } from "@/lib/env";

export async function requireCronSecret(request: Request) {
  const provided =
    request.headers.get("x-cron-secret") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (provided !== getEnv().CRON_SECRET) {
    throw apiError("UNAUTHORIZED", "Invalid cron secret");
  }
}
