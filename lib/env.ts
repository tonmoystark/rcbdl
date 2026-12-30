import "server-only";

const requiredServerVariables = [
  "DATABASE_URL",
  "DIRECT_URL",
  "BETTER_AUTH_SECRET",
  "BETTER_AUTH_URL",
  "GMAIL_USER",
  "GMAIL_APP_PASSWORD",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "CRON_SECRET",
] as const;

type ServerEnvironment = Record<(typeof requiredServerVariables)[number], string>;

let environment: ServerEnvironment | undefined;

export function getEnv(): ServerEnvironment {
  if (environment) return environment;

  const missing = requiredServerVariables.filter((key) => !process.env[key]?.trim());
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  environment = Object.fromEntries(
    requiredServerVariables.map((key) => [key, process.env[key]!.trim()]),
  ) as ServerEnvironment;

  return environment;
}
