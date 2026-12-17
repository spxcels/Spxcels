/**
 * Process-local rate limiting primitives.
 *
 * IMPORTANT: This store is not shared between instances. On a multi-instance
 * deployment (for example multiple Render instances) each process keeps its
 * own counters, and every counter is reset when the process restarts or is
 * redeployed. This provides per-instance brute-force protection, not
 * distributed rate limiting.
 */

export interface RateLimitDecision {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterMs: number;
  resetAt: number;
}

export interface InMemoryRateLimiterOptions {
  limit: number;
  windowMs: number;
  maxEntries?: number;
  now?: () => number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const DEFAULT_MAX_ENTRIES = 10_000;

export class InMemoryRateLimiter {
  private readonly buckets = new Map<string, Bucket>();
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly maxEntries: number;
  private readonly now: () => number;

  constructor({
    limit,
    windowMs,
    maxEntries = DEFAULT_MAX_ENTRIES,
    now = Date.now,
  }: InMemoryRateLimiterOptions) {
    if (!Number.isInteger(limit) || limit <= 0) {
      throw new Error(
        "Rate limit must be a positive integer.",
      );
    }

    if (!Number.isFinite(windowMs) || windowMs <= 0) {
      throw new Error(
        "Rate limit window must be a positive number of milliseconds.",
      );
    }

    if (!Number.isInteger(maxEntries) || maxEntries <= 0) {
      throw new Error(
        "Rate limit entry cap must be a positive integer.",
      );
    }

    this.limit = limit;
    this.windowMs = windowMs;
    this.maxEntries = maxEntries;
    this.now = now;
  }

  /**
   * Checks the current state without consuming an attempt.
   */
  peek(key: string): RateLimitDecision {
    const now = this.now();
    const bucket = this.buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      return {
        allowed: true,
        limit: this.limit,
        remaining: this.limit,
        retryAfterMs: 0,
        resetAt: now + this.windowMs,
      };
    }

    return this.toDecision(bucket, now);
  }

  /**
   * Consumes one attempt for the key.
   *
   * Once the limit is reached, further calls do not increase the counter and
   * report how long remains before the window resets.
   */
  consume(key: string): RateLimitDecision {
    const now = this.now();
    let bucket = this.buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      if (bucket) {
        this.buckets.delete(key);
      }

      this.ensureCapacity(now);

      bucket = {
        count: 0,
        resetAt: now + this.windowMs,
      };

      this.buckets.set(key, bucket);
    }

    if (bucket.count >= this.limit) {
      return this.toDecision(
        bucket,
        now,
        false,
      );
    }

    bucket.count += 1;

    return this.toDecision(
      bucket,
      now,
      true,
    );
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }

  get size(): number {
    return this.buckets.size;
  }

  private toDecision(
    bucket: Bucket,
    now: number,
    accepted = bucket.count < this.limit,
  ): RateLimitDecision {
    return {
      allowed: accepted,
      limit: this.limit,
      remaining: Math.max(
        0,
        this.limit - bucket.count,
      ),
      retryAfterMs: accepted
        ? 0
        : Math.max(0, bucket.resetAt - now),
      resetAt: bucket.resetAt,
    };
  }

  /**
   * Keeps attacker-controlled keys from growing memory without bound.
   * Expired buckets are removed first; if the map is still full, the oldest
   * insertion is evicted. Eviction can only make the limiter more permissive
   * under extreme key churn and never enables a blocked key to bypass a
   * counter that is still present.
   */
  private ensureCapacity(now: number): void {
    if (this.buckets.size < this.maxEntries) {
      return;
    }

    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) {
        this.buckets.delete(key);
      }
    }

    while (this.buckets.size >= this.maxEntries) {
      const oldest = this.buckets.keys().next();

      if (oldest.done) {
        return;
      }

      this.buckets.delete(oldest.value);
    }
  }
}
