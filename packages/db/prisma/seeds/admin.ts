import type { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 10;
const MIN_PASSWORD_LENGTH = 12;
const MAX_BCRYPT_PASSWORD_BYTES = 72;
const MAX_NAME_LENGTH = 100;

// Stable, application-specific key for PostgreSQL's transaction-level
// advisory lock. All bootstrap processes must use the same key so that only
// one of them can check for and create the first administrator at a time.
const ADMIN_BOOTSTRAP_LOCK_KEY = 0x53505843454c4144n; // "SPXCELAD"

const COMMON_WEAK_PASSWORDS = new Set([
  "adminadmin",
  "changeme",
  "changeme123",
  "letmein",
  "letmein123",
  "password",
  "password123",
  "password123!",
  "qwerty",
  "qwerty123",
  "spexcel123",
  "superadmin",
  "welcome",
  "welcome123",
]);

export interface AdminBootstrapEnv {
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
  ADMIN_NAME?: string;
  [key: string]: string | undefined;
}

export interface AdminBootstrapConfig {
  email: string;
  password: string;
  name: string | null;
}

export type AdminBootstrapStatus =
  | "created"
  | "skipped"
  | "conflict";

export interface AdminBootstrapResult {
  status: AdminBootstrapStatus;
  message: string;
}

export class AdminBootstrapConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminBootstrapConfigError";
  }
}

function requireValue(
  value: string | undefined,
  name: string,
): string {
  const trimmed = value?.trim();

  if (!trimmed) {
    throw new AdminBootstrapConfigError(
      `${name} is required.`,
    );
  }

  return trimmed;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function validateEmail(email: string): void {
  const isValid =
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  if (!isValid) {
    throw new AdminBootstrapConfigError(
      "ADMIN_EMAIL must be a valid email address.",
    );
  }
}

function validatePassword(password: string): void {
  if (password !== password.trim()) {
    throw new AdminBootstrapConfigError(
      "ADMIN_PASSWORD must not have leading or trailing whitespace.",
    );
  }

  if (bcrypt.truncates(password)) {
    throw new AdminBootstrapConfigError(
      `ADMIN_PASSWORD must be at most ${MAX_BCRYPT_PASSWORD_BYTES} bytes when UTF-8 encoded; longer passwords would be silently truncated by bcrypt.`,
    );
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new AdminBootstrapConfigError(
      `ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
    );
  }

  if (
    COMMON_WEAK_PASSWORDS.has(
      password.toLowerCase(),
    )
  ) {
    throw new AdminBootstrapConfigError(
      "ADMIN_PASSWORD is too common.",
    );
  }

  const characterClasses = [
    /[a-z]/,
    /[A-Z]/,
    /\d/,
    /[^A-Za-z0-9]/,
  ].filter((pattern) => pattern.test(password)).length;

  if (characterClasses < 3) {
    throw new AdminBootstrapConfigError(
      "ADMIN_PASSWORD must include at least three of: lowercase letters, uppercase letters, numbers, symbols.",
    );
  }
}

export function resolveAdminBootstrapConfig(
  env: AdminBootstrapEnv = process.env,
): AdminBootstrapConfig {
  const email = normalizeEmail(
    requireValue(
      env.ADMIN_EMAIL,
      "ADMIN_EMAIL",
    ),
  );

  const password = env.ADMIN_PASSWORD ?? "";

  if (!password.trim()) {
    throw new AdminBootstrapConfigError(
      "ADMIN_PASSWORD is required.",
    );
  }

  validateEmail(email);
  validatePassword(password);

  const name = env.ADMIN_NAME?.trim() || null;

  if (name && name.length > MAX_NAME_LENGTH) {
    throw new AdminBootstrapConfigError(
      `ADMIN_NAME must be ${MAX_NAME_LENGTH} characters or fewer.`,
    );
  }

  return {
    email,
    password,
    name,
  };
}

export async function bootstrapAdmin(
  prisma: PrismaClient,
  config: AdminBootstrapConfig,
): Promise<AdminBootstrapResult> {
  const email = normalizeEmail(config.email);

  try {
    return await prisma.$transaction(
      async (tx) => {
        // Transaction-level advisory locks are released automatically by
        // PostgreSQL on commit or rollback. Acquiring the lock first makes the
        // existence check and creation atomic across bootstrap processes.
        //
        // `$queryRaw` is the correct Prisma API for a SELECT. The advisory lock
        // function returns PostgreSQL `void`, which Prisma cannot deserialize,
        // so cast it to text and discard the harmless scalar result.
        await tx.$queryRaw<Array<{ lockAcquired: string }>>`
          SELECT pg_advisory_xact_lock(${ADMIN_BOOTSTRAP_LOCK_KEY})::text AS "lockAcquired"
        `;

        const existing = await tx.admin.findFirst({
          select: {
            id: true,
            email: true,
          },
        });

        if (existing) {
          const isSameEmail =
            normalizeEmail(existing.email) === email;

          if (isSameEmail) {
            return {
              status: "skipped",
              message:
                "Administrator already exists; no changes were made.",
            };
          }

          return {
            status: "conflict",
            message:
              "An administrator already exists; refusing to create a second bootstrap administrator.",
          };
        }

        const hashedPassword = await bcrypt.hash(
          config.password,
          BCRYPT_ROUNDS,
        );

        await tx.admin.create({
          data: {
            email,
            password: hashedPassword,
            name: config.name,
          },
          select: {
            id: true,
          },
        });

        return {
          status: "created",
          message: "Administrator created successfully.",
        };
      },
    );
  } catch (error) {
    // A concurrent writer that does not use the advisory lock can still win
    // the unique-email race. The transaction has rolled back, so there is no
    // partial write to clean up.
    if (isUniqueConstraintError(error)) {
      return {
        status: "skipped",
        message:
          "Administrator already exists; no changes were made.",
      };
    }

    throw error;
  }
}

function isUniqueConstraintError(
  error: unknown,
): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code ===
      "P2002"
  );
}
