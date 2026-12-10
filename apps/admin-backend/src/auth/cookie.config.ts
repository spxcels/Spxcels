import { ConfigService } from "@nestjs/config";
import type { CookieOptions } from "express";

import { getJwtExpiresInMs } from "./jwt.config";

const DEFAULT_COOKIE_NAME = "spxcel_token";
const DEFAULT_SAME_SITE: SameSiteValue = "lax";
const DEFAULT_PATH = "/";

type SameSiteValue = "lax" | "strict" | "none";

function isProduction(configService: ConfigService): boolean {
  return (
    configService
      .get<string>("NODE_ENV")
      ?.trim()
      .toLowerCase() === "production"
  );
}

export function getCookieName(configService: ConfigService): string {
  const name =
    configService.get<string>("COOKIE_NAME") ?? DEFAULT_COOKIE_NAME;

  if (!name || name.trim() !== name) {
    throw new Error(
      "COOKIE_NAME must be non-empty and must not contain surrounding whitespace.",
    );
  }

  return name;
}

function getCookieSecure(configService: ConfigService): boolean {
  const configured = configService.get<string>("COOKIE_SECURE");

  if (configured === undefined || configured.trim() === "") {
    return isProduction(configService);
  }

  const normalized = configured.trim().toLowerCase();

  if (normalized !== "true" && normalized !== "false") {
    throw new Error('COOKIE_SECURE must be "true" or "false".');
  }

  const secure = normalized === "true";

  if (isProduction(configService) && !secure) {
    throw new Error(
      "COOKIE_SECURE must be true when NODE_ENV=production.",
    );
  }

  return secure;
}

function getCookieSameSite(
  configService: ConfigService,
): SameSiteValue {
  const configured =
    configService.get<string>("COOKIE_SAME_SITE") ?? DEFAULT_SAME_SITE;
  const normalized = configured.trim().toLowerCase();

  if (
    normalized !== "lax" &&
    normalized !== "strict" &&
    normalized !== "none"
  ) {
    throw new Error(
      'COOKIE_SAME_SITE must be "lax", "strict", or "none".',
    );
  }

  return normalized;
}

function getCookieDomain(
  configService: ConfigService,
): string | undefined {
  const domain = configService
    .get<string>("COOKIE_DOMAIN")
    ?.trim();

  if (!domain) {
    return undefined;
  }

  if (
    domain.includes("://") ||
    domain.includes("/") ||
    domain.includes("?") ||
    domain.includes("#")
  ) {
    throw new Error(
      "COOKIE_DOMAIN must be a hostname without a scheme, path, query, or fragment.",
    );
  }

  return domain;
}

function getCookiePath(configService: ConfigService): string {
  const path = (
    configService.get<string>("COOKIE_PATH") ?? DEFAULT_PATH
  ).trim();

  if (!path.startsWith("/") || path.includes("?") || path.includes("#")) {
    throw new Error(
      "COOKIE_PATH must start with / and must not contain a query or fragment.",
    );
  }

  return path;
}

export function getCookieOptions(
  configService: ConfigService,
): CookieOptions {
  const sameSite = getCookieSameSite(configService);
  const secure = getCookieSecure(configService);

  if (sameSite === "none" && !secure) {
    throw new Error(
      "COOKIE_SAME_SITE=none requires COOKIE_SECURE=true.",
    );
  }

  return {
    httpOnly: true,
    secure,
    sameSite,
    domain: getCookieDomain(configService),
    path: getCookiePath(configService),
    maxAge: getJwtExpiresInMs(configService),
  };
}

export function getCookieClearOptions(
  configService: ConfigService,
): CookieOptions {
  const options = getCookieOptions(configService);

  return {
    httpOnly: options.httpOnly,
    secure: options.secure,
    sameSite: options.sameSite,
    domain: options.domain,
    path: options.path,
  };
}

/**
 * Validates cookie settings during bootstrap so invalid security
 * combinations fail before the server starts accepting requests.
 */
export function validateCookieConfig(
  configService: ConfigService,
): void {
  getCookieName(configService);
  getCookieOptions(configService);
}
