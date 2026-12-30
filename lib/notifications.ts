import "server-only";

import { prisma } from "@/lib/prisma";
import { sendEmail, type EmailTemplate } from "@/lib/email";
import type { NotificationType } from "@/app/generated/prisma/client";

export async function notify(
  userId: string,
  type: NotificationType,
  title: string,
  message: string,
  options: { email?: EmailTemplate; recipientEmail?: string } = {},
) {
  const notification = await prisma.notification.create({
    data: { userId, type, title, message },
  });

  if (options.email && options.recipientEmail) {
    void sendEmail(options.email, options.recipientEmail, message).catch((error) =>
      console.error("Failed to send notification email", error),
    );
  }

  return notification;
}
