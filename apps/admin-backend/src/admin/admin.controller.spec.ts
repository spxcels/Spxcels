/// <reference types="jest" />

import type { Response } from "express";

import { AdminController } from "./admin.controller";
import type { AdminService } from "./admin.service";

function createResponse() {
  const status = jest.fn();

  return {
    response: { status } as unknown as Response,
    status,
  };
}

function createController(
  getDatabaseStatus: jest.Mock,
): AdminController {
  const service = {
    getDatabaseStatus,
  } as unknown as AdminService;

  return new AdminController(service);
}

describe("AdminController database status", () => {
  it("returns 200 and the safe status when connected", async () => {
    const status = {
      provider: "PostgreSQL" as const,
      connected: true,
      latencyMs: 12,
      checkedAt: "2026-12-13T00:00:00.000Z",
    };
    const getDatabaseStatus = jest
      .fn()
      .mockResolvedValue(status);
    const controller = createController(getDatabaseStatus);
    const { response, status: setStatus } =
      createResponse();

    const result =
      await controller.getDatabaseStatus(response);

    expect(getDatabaseStatus).toHaveBeenCalledTimes(1);
    expect(setStatus).toHaveBeenCalledWith(200);
    expect(result).toEqual(status);
  });

  it("returns 503 and the safe status when unavailable", async () => {
    const status = {
      provider: "PostgreSQL" as const,
      connected: false,
      latencyMs: null,
      checkedAt: "2026-12-13T00:00:00.000Z",
    };
    const getDatabaseStatus = jest
      .fn()
      .mockResolvedValue(status);
    const controller = createController(getDatabaseStatus);
    const { response, status: setStatus } =
      createResponse();

    const result =
      await controller.getDatabaseStatus(response);

    expect(getDatabaseStatus).toHaveBeenCalledTimes(1);
    expect(setStatus).toHaveBeenCalledWith(503);
    expect(result).toEqual(status);
    expect(JSON.stringify(result)).not.toContain("message");
    expect(JSON.stringify(result)).not.toContain("error");
  });
});
