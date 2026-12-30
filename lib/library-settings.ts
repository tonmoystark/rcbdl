import "server-only";

import { prisma } from "@/lib/prisma";

export async function getLibrarySettings() {
  return prisma.librarySettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
}
