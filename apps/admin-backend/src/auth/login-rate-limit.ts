import { Injectable } from "@nestjs/common";
import type { Request } from "express";

import { InMemoryRateLimiter } from "../utils/rate-limit";

/**
 * Login brute-force limits.
 *
 * The implementation is intentionally per-process and in-memory. Counters are
 * not shared across Render instances and reset on restart/redeploy. This
 * protects each instance against repeated attempts; it is not distributed
 * rate limiting.
 */
export const LOGIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_RATE_LIMIT_IP_ATTEMPTS = 20;
export const LOGIN_RATE_LIMIT_ACCOUNT_ATTEMPTS = 5;

export interface LoginRateLimitDecision {
  allowed: boolean;
  retryAfterSeconds: number;
}

export function normalizeLoginEmail(
  email: string,
): string {
  return email.trim().toLowerCase();
}

export function getLoginClientIp(
  req: Request,
): string {
  const ip = req.ip?.trim();

  if (ip) {
    return ip;
  }

  const remoteAddress =
    req.socket?.remoteAddress?.trim();

  return remoteAddress || "unknown";
}

@Injectable()
export class LoginRateLimiter {
  private readonly ipLimiter: InMemoryRateLimiter;
  private readonly accountLimiter: InMemoryRateLimiter;

  constructor() {
    this.ipLimiter = new InMemoryRateLimiter({
      limit: LOGIN_RATE_LIMIT_IP_ATTEMPTS,
      windowMs: LOGIN_RATE_LIMIT_WINDOW_MS,
    });

    this.accountLimiter = new InMemoryRateLimiter({
      limit: LOGIN_RATE_LIMIT_ACCOUNT_ATTEMPTS,
      windowMs: LOGIN_RATE_LIMIT_WINDOW_MS,
    });
  }

  /**
   * Applies both the client-IP and normalized-email limits.
   *
   * Both buckets are checked before either is consumed, so a request that is
   * already blocked by one limit does not keep penalizing the other key.
   */
  checkAndConsume(
    clientIp: string,
    normalizedEmail: string,
  ): LoginRateLimitDecision {
    const ipState = this.ipLimiter.peek(clientIp);
    const accountState =
      this.accountLimiter.peek(normalizedEmail);

    if (!ipState.allowed || !accountState.allowed) {
      const retryAfterMs = Math.max(
        ipState.allowed ? 0 : ipState.retryAfterMs,
        accountState.allowed
          ? 0
          : accountState.retryAfterMs,
      );

      return {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil(retryAfterMs / 1000),
        ),
      };
    }

    this.ipLimiter.consume(clientIp);
    this.accountLimiter.consume(normalizedEmail);

    return {
      allowed: true,
      retryAfterSeconds: 0,
    };
  }

  /**
   * Clears failed-attempt history for an account after a successful login.
   * The client-IP bucket is intentionally not cleared.
   */
  resetAccount(normalizedEmail: string): void {
    this.accountLimiter.reset(normalizedEmail);
  }
}
