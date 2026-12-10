import { ConfigService } from "@nestjs/config";

const DEFAULT_DEVELOPMENT_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

function isProduction(configService: ConfigService): boolean {
  return (
    configService
      .get<string>("NODE_ENV")
      ?.trim()
      .toLowerCase() === "production"
  );
}

function normalizeOrigin(origin: string): string {
  if (origin.includes("*")) {
    throw new Error(
      "CORS_ORIGINS does not support wildcard origins.",
    );
  }

  let url: URL;

  try {
    url = new URL(origin);
  } catch {
    throw new Error(
      `CORS_ORIGINS contains an invalid origin: ${origin}`,
    );
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(
      `CORS_ORIGINS must use http or https: ${origin}`,
    );
  }

  if (url.username || url.password) {
    throw new Error(
      "CORS_ORIGINS must not contain embedded credentials.",
    );
  }

  if (url.pathname !== "/" || url.search || url.hash) {
    throw new Error(
      `CORS_ORIGINS entries must be exact origins without paths, queries, or fragments: ${origin}`,
    );
  }

  return url.origin;
}

function validateProductionOrigin(origin: string): void {
  const url = new URL(origin);

  if (url.protocol !== "https:") {
    throw new Error(
      `CORS_ORIGINS must use HTTPS in production: ${origin}`,
    );
  }

  if (
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1" ||
    url.hostname === "::1" ||
    url.hostname === "[::1]"
  ) {
    throw new Error(
      `CORS_ORIGINS must not use localhost in production: ${origin}`,
    );
  }
}

export function getCorsOrigins(
  configService: ConfigService,
): string[] {
  const configured = configService.get<string>("CORS_ORIGINS");

  if (configured === undefined || configured.trim() === "") {
    if (isProduction(configService)) {
      throw new Error(
        "CORS_ORIGINS must be configured in production with exact HTTPS origins.",
      );
    }

    return [...DEFAULT_DEVELOPMENT_ORIGINS];
  }

  const origins = configured
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0)
    .map(normalizeOrigin);

  if (origins.length === 0) {
    if (isProduction(configService)) {
      throw new Error(
        "CORS_ORIGINS must be configured in production with exact HTTPS origins.",
      );
    }

    return [...DEFAULT_DEVELOPMENT_ORIGINS];
  }

  if (isProduction(configService)) {
    for (const origin of origins) {
      validateProductionOrigin(origin);
    }
  }

  return [...new Set(origins)];
}
