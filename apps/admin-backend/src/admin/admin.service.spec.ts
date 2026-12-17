/// <reference types="jest" />

import type { PrismaService } from "../prisma/prisma.service";
import { AdminService } from "./admin.service";

function createService(queryRaw: jest.Mock): AdminService {
  const prisma = {
    $queryRaw: queryRaw,
  } as unknown as PrismaService;

  return new AdminService(prisma);
}

describe("AdminService database status", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("returns measured latency for a successful check", async () => {
    const queryRaw = jest
      .fn()
      .mockResolvedValue([{ "?column?": 1 }]);
    const service = createService(queryRaw);
    const before = Date.now();

    const status = await service.getDatabaseStatus();

    const after = Date.now();
    const checkedAt = new Date(status.checkedAt).getTime();

    expect(queryRaw).toHaveBeenCalledTimes(1);
    expect(status.provider).toBe("PostgreSQL");
    expect(status.connected).toBe(true);
    expect(status.latencyMs).toEqual(expect.any(Number));
    expect(status.latencyMs).toBeGreaterThanOrEqual(0);
    expect(checkedAt).toBeGreaterThanOrEqual(before);
    expect(checkedAt).toBeLessThanOrEqual(after);
  });

  it("returns a safe unavailable status when the check fails", async () => {
    const queryRaw = jest.fn().mockRejectedValue(
      new Error(
        "connect ECONNREFUSED 127.0.0.1:5432 user=admin password=secret",
      ),
    );
    const service = createService(queryRaw);

    const status = await service.getDatabaseStatus();

    expect(status).toEqual({
      provider: "PostgreSQL",
      connected: false,
      latencyMs: null,
      checkedAt: expect.any(String),
    });

    const serialized = JSON.stringify(status);

    expect(serialized).not.toContain("ECONNREFUSED");
    expect(serialized).not.toContain("127.0.0.1");
    expect(serialized).not.toContain("password");
    expect(serialized).not.toContain("secret");
  });

  it("times out a hanging check without throwing", async () => {
    jest.useFakeTimers();

    const queryRaw = jest.fn(
      () => new Promise(() => undefined),
    );
    const service = createService(queryRaw);

    const result = service.getDatabaseStatus();

    await jest.advanceTimersByTimeAsync(3_000);

    await expect(result).resolves.toEqual({
      provider: "PostgreSQL",
      connected: false,
      latencyMs: null,
      checkedAt: expect.any(String),
    });
  });
});
