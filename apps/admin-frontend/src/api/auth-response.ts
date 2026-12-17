const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidAdminEmail(
  value: string,
): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export interface AdminUser {
  id: number;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export class AuthResponseError extends Error {
  constructor(
    message = "The authentication service returned an invalid response.",
  ) {
    super(message);
    this.name = "AuthResponseError";
  }
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function parseTimestamp(
  value: unknown,
): string | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== "string") {
    throw new AuthResponseError();
  }

  const timestamp = value.trim();

  if (
    timestamp === "" ||
    Number.isNaN(Date.parse(timestamp))
  ) {
    throw new AuthResponseError();
  }

  return timestamp;
}

export function parseAdminUser(value: unknown): AdminUser {
  if (!isRecord(value)) {
    throw new AuthResponseError();
  }

  const {
    id,
    email,
    name,
    avatarUrl,
    createdAt,
    updatedAt,
  } = value;

  if (
    typeof id !== "number" ||
    !Number.isSafeInteger(id) ||
    id <= 0
  ) {
    throw new AuthResponseError();
  }

  if (
    typeof email !== "string" ||
    !isValidAdminEmail(email)
  ) {
    throw new AuthResponseError();
  }

  if (
    name !== undefined &&
    name !== null &&
    typeof name !== "string"
  ) {
    throw new AuthResponseError();
  }

  if (
    avatarUrl !== undefined &&
    avatarUrl !== null &&
    typeof avatarUrl !== "string"
  ) {
    throw new AuthResponseError();
  }

  const trimmedAvatarUrl =
    typeof avatarUrl === "string"
      ? avatarUrl.trim()
      : "";

  return {
    id,
    email: email.trim(),
    name: typeof name === "string" ? name : null,
    avatarUrl: trimmedAvatarUrl || null,
    createdAt: parseTimestamp(createdAt),
    updatedAt: parseTimestamp(updatedAt),
  };
}

export interface ChangePasswordResult {
  ok: true;
}

// The backend returns { ok: true } after a successful password change.
export function parseChangePasswordResult(
  value: unknown,
): ChangePasswordResult {
  if (!isRecord(value) || value.ok !== true) {
    throw new AuthResponseError(
      "The password change service returned an invalid response.",
    );
  }

  return { ok: true };
}
