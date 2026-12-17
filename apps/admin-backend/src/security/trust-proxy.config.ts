import { ConfigService } from "@nestjs/config";

/**
 * Number of reverse-proxy hops Express may trust when deriving `req.ip`.
 *
 * - 0 / unset: ignore `X-Forwarded-*` headers (safe for direct exposure).
 * - 1: trust exactly the immediate proxy, as used by Render.
 * - Any other explicit value: trust that exact number of hops.
 *
 * Express walks `X-Forwarded-For` from right to left and stops at the first
 * address that is not covered by the trusted hop count, so arbitrary
 * client-supplied forwarding headers cannot choose the client IP.
 */
export type TrustProxySetting = number | false;

const MAX_TRUSTED_PROXY_HOPS = 10;

function parseConfiguredHops(
  configService: ConfigService,
): number | null {
  const configured = configService
    .get<string>("TRUST_PROXY_HOPS")
    ?.trim();

  if (!configured) {
    return null;
  }

  if (!/^\d+$/.test(configured)) {
    throw new Error(
      "TRUST_PROXY_HOPS must be a non-negative integer.",
    );
  }

  const hops = Number(configured);

  if (
    !Number.isSafeInteger(hops) ||
    hops > MAX_TRUSTED_PROXY_HOPS
  ) {
    throw new Error(
      `TRUST_PROXY_HOPS must be between 0 and ${MAX_TRUSTED_PROXY_HOPS}.`,
    );
  }

  return hops;
}

export function getTrustProxySetting(
  configService: ConfigService,
): TrustProxySetting {
  const configuredHops = parseConfiguredHops(configService);

  if (configuredHops !== null) {
    return configuredHops === 0 ? false : configuredHops;
  }

  // Render runs exactly one reverse proxy in front of the application and
  // sets RENDER=true. Trusting that single hop lets Express resolve the
  // client IP without trusting arbitrary forwarding headers on other hosts.
  const isRender =
    configService
      .get<string>("RENDER")
      ?.trim()
      .toLowerCase() === "true";

  return isRender ? 1 : false;
}
