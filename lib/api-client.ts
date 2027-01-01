export type ApiErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION_ERROR"
  | "POLICY_VIOLATION"
  | "INTERNAL_ERROR";

interface ApiErrorPayload {
  error?: string;
  code?: ApiErrorCode;
  details?: unknown;
}

export class ClientApiError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ClientApiError";
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, { ...options, headers });
  if (response.status === 204) return undefined as T;

  const payload = (await response.json().catch(() => null)) as
    | T
    | ApiErrorPayload
    | null;

  if (!response.ok) {
    const error = (payload ?? {}) as ApiErrorPayload;
    if (response.status === 401 && typeof window !== "undefined") {
      // Full navigation is required so auth state and the protected route are reloaded.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/sign-in");
    }
    throw new ClientApiError(
      error.code ?? "INTERNAL_ERROR",
      error.error ?? "The request could not be completed",
      error.details,
    );
  }

  return payload as T;
}
