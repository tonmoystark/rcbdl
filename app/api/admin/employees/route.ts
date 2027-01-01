export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { apiError, apiErrorResponse } from "@/lib/api-errors";
import { createAccountWithTemporaryPassword } from "@/lib/admin-users";
import { logAudit } from "@/lib/audit";
import { employeeCreateSchema } from "@/lib/validations/user.schema";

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
