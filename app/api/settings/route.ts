export const dynamic = "force-dynamic";

import { getLibrarySettings } from "@/lib/library-settings";
import { requireRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { updateLibrarySettingsSchema } from "@/lib/validations/settings.schema";

export async function GET() {
  try {
    await requireRole("ADMIN", "EMPLOYEE");
    const settings = await getLibrarySettings();

    return Response.json(settings);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireRole("ADMIN");
    const body = await request.json();
    const parsed = updateLibrarySettingsSchema.safeParse(body);

    if (!parsed.success) {
      throw apiError(
        "VALIDATION_ERROR",
        "Invalid library settings",
        parsed.error.flatten(),
      );
    }

    const settings = await prisma.$transaction(async (tx) => {
      const updated = await tx.librarySettings.upsert({
        where: { id: 1 },
        update: parsed.data,
        create: { id: 1, ...parsed.data },
      });

      await logAudit(
        session.user.id,
        "SETTINGS_UPDATE",
        "LibrarySettings",
        "1",
        { changes: parsed.data },
        tx,
      );

      return updated;
    });

    return Response.json(settings);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
