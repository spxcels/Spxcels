/// <reference types="jest" />

import { InMemoryRateLimiter } from "./rate-limit";

describe("InMemoryRateLimiter", () => {
  it("allows attempts up to the limit and then blocks", () => {
    const now = 1_000;
    const limiter = new InMemoryRateLimiter({
      limit: 2,
      windowMs: 500,
      now: () => now,
    });

    const first = limiter.consume("client");
    const second = limiter.consume("client");
    const third = limiter.consume("client");

    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
    expect(third.retryAfterMs).toBe(500);
  });

  it("starts a fresh window after expiry", () => {
    let now = 0;
    const limiter = new InMemoryRateLimiter({
      limit: 1,
      windowMs: 1_000,
      now: () => now,
    });

    expect(limiter.consume("client").allowed).toBe(
      true,
    );
    expect(limiter.consume("client").allowed).toBe(
      false,
    );

    now = 1_000;

    const afterWindow = limiter.consume("client");

    expect(afterWindow.allowed).toBe(true);
    expect(afterWindow.remaining).toBe(0);
    expect(afterWindow.resetAt).toBe(2_000);
  });

  it("checks state without consuming an attempt", () => {
    const limiter = new InMemoryRateLimiter({
      limit: 1,
      windowMs: 1_000,
    });

    expect(limiter.peek("client").allowed).toBe(
      true,
    );
    expect(limiter.peek("client").allowed).toBe(
      true,
    );
    expect(limiter.peek("client").remaining).toBe(
      1,
    );

    expect(limiter.consume("client").allowed).toBe(
      true,
    );
    expect(limiter.peek("client").allowed).toBe(
      false,
    );
  });

  it("keeps keys independent", () => {
    const limiter = new InMemoryRateLimiter({
      limit: 1,
      windowMs: 1_000,
    });

    expect(limiter.consume("one").allowed).toBe(
      true,
    );
    expect(limiter.consume("two").allowed).toBe(
      true,
    );
    expect(limiter.consume("one").allowed).toBe(
      false,
    );
    expect(limiter.consume("two").allowed).toBe(
      false,
    );
  });

  it("can reset a key after a successful login", () => {
    const limiter = new InMemoryRateLimiter({
      limit: 1,
      windowMs: 1_000,
    });

    limiter.consume("account");
    expect(limiter.peek("account").allowed).toBe(
      false,
    );

    limiter.reset("account");

    expect(limiter.peek("account").allowed).toBe(
      true,
    );
    expect(limiter.consume("account").allowed).toBe(
      true,
    );
  });

  it("caps the number of tracked keys", () => {
    const limiter = new InMemoryRateLimiter({
      limit: 1,
      windowMs: 1_000,
      maxEntries: 2,
    });

    limiter.consume("one");
    limiter.consume("two");
    limiter.consume("three");

    expect(limiter.size).toBeLessThanOrEqual(2);
  });

  it("rejects invalid configuration", () => {
    expect(
      () =>
        new InMemoryRateLimiter({
          limit: 0,
          windowMs: 1_000,
        }),
    ).toThrow(/positive integer/);

    expect(
      () =>
        new InMemoryRateLimiter({
          limit: 1,
          windowMs: 0,
        }),
    ).toThrow(/positive number/);
  });
});
