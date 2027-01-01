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

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const renderEmail = (template: EmailTemplate, message: string) => {
  const title = subjects[template];
  const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br>");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f3f5f2;font-family:Arial,'Noto Sans Bengali',sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f5f2;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #dfe5df;box-shadow:0 8px 30px rgba(15,81,50,0.08);">
          <tr>
            <td style="background:#0f5132;padding:28px 36px;">
              <div style="font-size:14px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#d8eee1;">Bangla Department Library</div>
              <div style="margin-top:6px;font-size:20px;font-weight:700;color:#ffffff;">Rajshahi College</div>
            </td>
          </tr>
          <tr>
            <td style="padding:36px;">
              <h1 style="margin:0 0 18px;font-size:24px;line-height:1.35;color:#0f5132;">${escapeHtml(title)}</h1>
              <div style="font-size:16px;line-height:1.7;color:#343a34;">${safeMessage}</div>
              <div style="margin-top:28px;padding:16px 18px;background:#f6f8f6;border-left:4px solid #0f5132;border-radius:6px;font-size:13px;line-height:1.6;color:#596159;">
                This is an automated message from the Bangla Department Library. Please do not reply to this email.
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 36px;background:#f6f8f6;border-top:1px solid #dfe5df;font-size:12px;line-height:1.6;color:#687068;">
              Bangla Department Library, Rajshahi College<br>
              Rajshahi, Bangladesh
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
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
    html: renderEmail(template, message),
  });
}
