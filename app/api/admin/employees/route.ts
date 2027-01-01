export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { createAccountWithTemporaryPassword } from "@/lib/admin-users";
import { logAudit } from "@/lib/audit";
import {
  employeeCreateSchema,
  employeeListSchema,
} from "@/lib/validations/user.schema";

export async function GET(request: Request) {
  try {
    await requireRole("ADMIN");
    const parsed = employeeListSchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid employee filters", parsed.error.flatten());
    }

    const { page, limit, status, search } = parsed.data;
    const where = {
      ...(status ? { user: { status } } : {}),
      ...(search
        ? {
            OR: [
              { designation: { contains: search, mode: "insensitive" as const } },
              { phone: { contains: search, mode: "insensitive" as const } },
              { user: { name: { contains: search, mode: "insensitive" as const } } },
              { user: { email: { contains: search, mode: "insensitive" as const } } },
            ],
          }
        : {}),
    };

    const [employees, total] = await Promise.all([
      prisma.employeeProfile.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              status: true,
              banned: true,
              createdAt: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.employeeProfile.count({ where }),
    ]);

    return Response.json({
      data: employees,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole("ADMIN");
    const parsed = employeeCreateSchema.safeParse(await request.json());
    if (!parsed.success) {
      throw apiError("VALIDATION_ERROR", "Invalid employee", parsed.error.flatten());
    }

    const user = await createAccountWithTemporaryPassword({
      name: parsed.data.name,
      email: parsed.data.email,
      role: "EMPLOYEE",
      profile: parsed.data,
    });
    const profile = await prisma.employeeProfile.findUnique({
      where: { userId: user.id },
    });

    await logAudit(
      session.user.id,
      "EMPLOYEE_CREATE",
      "EmployeeProfile",
      profile?.id ?? user.id,
      { email: user.email },
    );

    return Response.json(user, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
