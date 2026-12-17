/// <reference types="jest" />

import type { Request } from "express";

import {
  getLoginClientIp,
  LOGIN_RATE_LIMIT_ACCOUNT_ATTEMPTS,
  LOGIN_RATE_LIMIT_IP_ATTEMPTS,
  LoginRateLimiter,
  normalizeLoginEmail,
} from "./login-rate-limit";

describe("login rate limiting", () => {
  it("normalizes email addresses for bucket keys", () => {
    expect(
      normalizeLoginEmail(
        "  Admin@Example.COM ",
      ),
    ).toBe("admin@example.com");
  });

  it("blocks repeated attempts from the same IP", () => {
    const limiter = new LoginRateLimiter();
    const clientIp = "203.0.113.10";

    for (
      let attempt = 0;
      attempt < LOGIN_RATE_LIMIT_IP_ATTEMPTS;
      attempt += 1
    ) {
      expect(
        limiter.checkAndConsume(
          clientIp,
          `user${attempt}@example.com`,
        ).allowed,
      ).toBe(true);
    }

    const blocked = limiter.checkAndConsume(
      clientIp,
      "another@example.com",
    );

    expect(blocked.allowed).toBe(false);
    expect(
      blocked.retryAfterSeconds,
    ).toBeGreaterThan(0);
  });

  it("blocks repeated attempts against the same account from different IPs", () => {
    const limiter = new LoginRateLimiter();
    const email = "admin@example.com";

    for (
      let attempt = 0;
      attempt < LOGIN_RATE_LIMIT_ACCOUNT_ATTEMPTS;
      attempt += 1
    ) {
      expect(
        limiter.checkAndConsume(
          `198.51.100.${attempt + 1}`,
          email,
        ).allowed,
      ).toBe(true);
    }

    const blocked = limiter.checkAndConsume(
      "198.51.100.200",
      email,
    );

    expect(blocked.allowed).toBe(false);
    expect(
      blocked.retryAfterSeconds,
    ).toBeGreaterThan(0);
  });

  it("does not keep penalizing an account after a successful login reset", () => {
    const limiter = new LoginRateLimiter();
    const email = "admin@example.com";

    for (
      let attempt = 0;
      attempt < LOGIN_RATE_LIMIT_ACCOUNT_ATTEMPTS;
      attempt += 1
    ) {
      limiter.checkAndConsume(
        `192.0.2.${attempt + 1}`,
        email,
      );
    }

    expect(
      limiter.checkAndConsume(
        "192.0.2.100",
        email,
      ).allowed,
    ).toBe(false);

    limiter.resetAccount(email);

    expect(
      limiter.checkAndConsume(
        "192.0.2.101",
        email,
      ).allowed,
    ).toBe(true);
  });

  it("falls back to the socket address when req.ip is missing", () => {
    const request = {
      socket: {
        remoteAddress: "127.0.0.1",
      },
    } as unknown as Request;

    expect(getLoginClientIp(request)).toBe(
      "127.0.0.1",
    );

    expect(
      getLoginClientIp({
        socket: {},
      } as unknown as Request),
    ).toBe("unknown");
  });
});
