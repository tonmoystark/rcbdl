import "server-only";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import type { Role } from "@/app/generated/prisma/client";

export async function createAccountWithTemporaryPassword(input: {
  name: string;
  email: string;
  role: Extract<Role, "EMPLOYEE" | "STUDENT">;
  profile?: {
    roll?: string;
    session?: string;
    academicYear?: number;
    phone?: string;
  };
}) {
  const temporaryPassword = randomBytes(18).toString("base64url");
  const result = await auth.api.createUser({
    headers: await headers(),
    body: {
      name: input.name,
      email: input.email,
      password: temporaryPassword,
      data: {
        mustChangePassword: true,
        role: input.role,
      },
    },
  });

  const user = await prisma.user.update({
    where: { id: result.user.id },
    data: {
      role: input.role,
      mustChangePassword: true,
      ...(input.role === "STUDENT"
        ? {
            studentProfile: {
              create: {
                roll: input.profile!.roll!,
                session: input.profile!.session!,
                academicYear: input.profile!.academicYear!,
                phone: input.profile?.phone,
              },
            },
          }
        : {
            employeeProfile: {
              create: {
                phone: input.profile?.phone,
              },
            },
          }),
    },
  });

  await sendEmail(
    "credentials",
    input.email,
    `Temporary password: ${temporaryPassword}\nSign in and change your password.`,
  );

  await auth.api.sendVerificationEmail({
    body: {
      email: input.email,
      callbackURL: "/sign-in",
    },
  });

  return user;
}
