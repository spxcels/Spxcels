import { ConfigService } from "@nestjs/config";

export type JwtExpiresIn = `${number}${"s" | "m" | "h" | "d"}`;

const DEFAULT_JWT_EXPIRES_IN: JwtExpiresIn = "7d";

/**
 * Resolves the JWT signing/verification secret from configuration.
 *
 * This is intentionally called during NestJS dependency initialization
 * (not at module evaluation time) so that ConfigModule has already loaded
 * the environment file.
 */
export function getJwtSecret(configService: ConfigService): string {
  const secret = configService.get<string>("JWT_SECRET");

  if (!secret || secret.trim() === "") {
    throw new Error(
      "JWT_SECRET is not configured. Set the JWT_SECRET environment variable before starting the admin backend.",
    );
  }

  return secret;
}

export function getJwtExpiresIn(
  configService: ConfigService,
): JwtExpiresIn {
  return (
    configService.get<JwtExpiresIn>("JWT_EXPIRES_IN") ??
    DEFAULT_JWT_EXPIRES_IN
  );
}

const DURATION_UNIT_MS: Record<"s" | "m" | "h" | "d", number> = {
  s: 1000,
  m: 1000 * 60,
  h: 1000 * 60 * 60,
  d: 1000 * 60 * 60 * 24,
};

/**
 * Converts the configured JWT lifetime to milliseconds so cookie expiry
 * cannot drift away from the token lifetime.
 */
export function getJwtExpiresInMs(
  configService: ConfigService,
): number {
  const expiresIn = getJwtExpiresIn(configService);
  const match = /^(\d+)([smhd])$/.exec(expiresIn);

  if (!match) {
    throw new Error(
      'JWT_EXPIRES_IN must use a duration such as "30m", "12h", or "7d".',
    );
  }

  const amount = Number(match[1]);
  const unit = match[2] as "s" | "m" | "h" | "d";
  const milliseconds = amount * DURATION_UNIT_MS[unit];

  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    !Number.isSafeInteger(milliseconds)
  ) {
    throw new Error(
      "JWT_EXPIRES_IN must represent a positive, finite duration.",
    );
  }

  return milliseconds;
}
