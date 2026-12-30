import "server-only";

import nodemailer from "nodemailer";

import { getEnv } from "@/lib/env";

const env = getEnv();

export const mailer = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: env.GMAIL_USER,
    pass: env.GMAIL_APP_PASSWORD,
  },
});

export type EmailTemplate =
  | "credentials"
  | "password-reset"
  | "request-approved"
  | "request-rejected"
  | "due-soon"
  | "overdue"
  | "fine-issued"
  | "account-suspended"
  | "account-promoted"
  | "announcement";

const subjects: Record<EmailTemplate, string> = {
  credentials: "Your library account credentials",
  "password-reset": "Reset your library password",
  "request-approved": "Your borrow request was approved",
  "request-rejected": "Your borrow request was rejected",
  "due-soon": "Your borrowed book is due soon",
  overdue: "Your borrowed book is overdue",
  "fine-issued": "A library fine was issued",
  "account-suspended": "Your library account was suspended",
  "account-promoted": "Your library account was promoted",
  announcement: "Library announcement",
};

export async function sendEmail(
  template: EmailTemplate,
  to: string,
  message: string,
) {
  return mailer.sendMail({
    from: env.GMAIL_USER,
    to,
    subject: subjects[template],
    text: message,
  });
}
