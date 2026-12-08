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
