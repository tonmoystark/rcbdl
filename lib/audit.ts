import "server-only";

import { prisma } from "@/lib/prisma";

type AuditTransaction = Pick<typeof prisma, "auditLog">;

export async function logAudit(
  actorId: string,
  action: string,
  entityType: string,
  entityId?: string | null,
  metadata?: unknown,
  transaction: AuditTransaction = prisma,
) {
  return transaction.auditLog.create({
    data: {
      actorId,
      action,
      entityType,
      entityId: entityId ?? null,
      metadata: metadata === undefined ? undefined : JSON.parse(JSON.stringify(metadata)),
    },
  });
}
