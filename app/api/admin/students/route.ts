export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { createAccountWithTemporaryPassword } from "@/lib/admin-users";
import { logAudit } from "@/lib/audit";
import {
  studentCreateSchema,
  studentListSchema,
} from "@/lib/validations/user.schema";

export async function GET(request: Request) {
  try {
    await requireRole("ADMIN");
    const parsed = studentListSchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid student filters", parsed.error.flatten());
    }

    const { page, limit, session, academicYear, status, search } = parsed.data;
    const where = {
      ...(session ? { session } : {}),
      ...(academicYear ? { academicYear } : {}),
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { roll: { contains: search, mode: "insensitive" as const } },
              { user: { name: { contains: search, mode: "insensitive" as const } } },
              { user: { email: { contains: search, mode: "insensitive" as const } } },
            ],
          }
        : {}),
    };

    const [students, total] = await Promise.all([
      prisma.studentProfile.findMany({
        where,
        include: { user: true },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.studentProfile.count({ where }),
    ]);

    return Response.json({
      data: students,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole("ADMIN");
    const parsed = studentCreateSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid student", parsed.error.flatten());
    }

    const existing = await prisma.studentProfile.findUnique({
      where: {
        session_roll: {
          session: parsed.data.session,
          roll: parsed.data.roll,
        },
      },
    });
    if (existing) {
      throw apiError("CONFLICT", "A student with this session and roll already exists");
    }

    const user = await createAccountWithTemporaryPassword({
      name: parsed.data.name,
      email: parsed.data.email,
      role: "STUDENT",
      profile: parsed.data,
    });
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
    });

    await logAudit(
      session.user.id,
      "STUDENT_CREATE",
      "StudentProfile",
      profile?.id ?? user.id,
      { email: user.email },
    );

    return Response.json(user, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
