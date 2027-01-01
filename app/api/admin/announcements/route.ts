export const dynamic = "force-dynamic";

import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { logAudit } from "@/lib/audit";
import { notify } from "@/lib/notifications";
import { sendEmail } from "@/lib/email";

const createAnnouncementSchema = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(5000),
  roleTarget: z.enum(["ADMIN", "EMPLOYEE", "STUDENT"]).optional(),
  yearTarget: z.number().int().min(1).max(4).optional(),
  expiresAt: z.string().datetime({ offset: true }).optional(),
});

export async function GET() {
  try {
    await requireRole("ADMIN");
    const announcements = await prisma.announcement.findMany({
      orderBy: { createdAt: "desc" },
    });
    return Response.json(announcements);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole("ADMIN");
    const parsed = createAnnouncementSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid announcement", parsed.error.flatten());
    }

    const announcement = await prisma.$transaction(async (tx) => {
      const created = await tx.announcement.create({
        data: {
          title: parsed.data.title,
          body: parsed.data.body,
          createdById: session.user.id,
          roleTarget: parsed.data.roleTarget,
          yearTarget: parsed.data.yearTarget,
          expiresAt: parsed.data.expiresAt
            ? new Date(parsed.data.expiresAt)
            : null,
        },
      });
      await logAudit(
        session.user.id,
        "ANNOUNCEMENT_CREATE",
        "Announcement",
        created.id,
        { roleTarget: parsed.data.roleTarget, yearTarget: parsed.data.yearTarget },
        tx,
      );
      return created;
    });

    const recipients = await prisma.user.findMany({
      where: {
        ...(parsed.data.roleTarget
          ? { role: parsed.data.roleTarget }
          : {}),
        ...(parsed.data.yearTarget
          ? { studentProfile: { academicYear: parsed.data.yearTarget } }
          : {}),
      },
      select: { id: true, email: true },
    });

    await Promise.all(
      recipients.map(async (recipient) => {
        await notify(
          recipient.id,
          "ANNOUNCEMENT",
          announcement.title,
          announcement.body,
        );
        await sendEmail("announcement", recipient.email, announcement.body).catch((error) =>
          console.error("Failed to send announcement email", error),
        );
      }),
    );

    return Response.json(announcement, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
