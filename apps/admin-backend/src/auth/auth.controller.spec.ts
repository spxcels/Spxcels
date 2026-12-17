/// <reference types="jest" />

import {
  BadRequestException,
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import type {
  Request,
  Response,
} from "express";
import * as bcrypt from "bcrypt";

import type { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedRequest } from "../types/auth-request";
import type { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import {
  LOGIN_RATE_LIMIT_ACCOUNT_ATTEMPTS,
  LOGIN_RATE_LIMIT_IP_ATTEMPTS,
  LoginRateLimiter,
} from "./login-rate-limit";

const VALID_PASSWORD =
  "Correct-Password-123!";
const NEW_PASSWORD =
  "Even-Better-Password-456!";

function createConfigService(): ConfigService {
  return {
    get: jest.fn().mockReturnValue(undefined),
  } as unknown as ConfigService;
}

function createResponse() {
  const setHeader = jest.fn();
  const cookie = jest.fn();

  return {
    response: {
      setHeader,
      cookie,
    } as unknown as Response,
    setHeader,
    cookie,
  };
}

function createLoginRequest(
  ip: string,
): Request {
  return {
    ip,
    socket: { remoteAddress: ip },
  } as unknown as Request;
}

function createAuthenticatedRequest(
  ip: string,
): AuthenticatedRequest {
  return {
    ip,
    socket: { remoteAddress: ip },
    user: {
      id: 1,
      email: "admin@example.com",
    },
  } as unknown as AuthenticatedRequest;
}

async function rejectionOf(
  promise: Promise<unknown>,
): Promise<unknown> {
  try {
    await promise;
    return null;
  } catch (error) {
    return error;
  }
}

async function createContext() {
  const passwordHash = await bcrypt.hash(
    VALID_PASSWORD,
    4,
  );

  const admin = {
    id: 1,
    email: "admin@example.com",
    password: passwordHash,
    name: "Admin",
    avatarUrl: null,
  };

  const findUnique = jest.fn(
    async (args: {
      where?: {
        email?: string;
        id?: number;
      };
    }) => {
      if (args.where?.email !== undefined) {
        return args.where.email === admin.email
          ? { ...admin }
          : null;
      }

      if (args.where?.id !== undefined) {
        return args.where.id === admin.id
          ? { ...admin }
          : null;
      }

      return null;
    },
  );

  const update = jest.fn(
    async (args: {
      where: { id: number };
      data: { password: string };
    }) => {
      return {
        ...admin,
        password: args.data.password,
      };
    },
  );

  const prisma = {
    admin: {
      findUnique,
      update,
    },
  } as unknown as PrismaService;

  const login = jest
    .fn()
    .mockReturnValue("signed-token");

  const authService = {
    login,
  } as unknown as AuthService;

  const controller = new AuthController(
    authService,
    prisma,
    createConfigService(),
    new LoginRateLimiter(),
  );

  return {
    controller,
    admin,
    findUnique,
    update,
    login,
  };
}

describe("AuthController login security", () => {
  it("returns the same generic error for unknown and known accounts", async () => {
    const { controller, admin } =
      await createContext();

    const knownError = await rejectionOf(
      controller.login(
        {
          email: admin.email,
          password: "wrong-password",
        },
        createLoginRequest("203.0.113.1"),
        createResponse().response,
      ),
    );

    const unknownError = await rejectionOf(
      controller.login(
        {
          email: "missing@example.com",
          password: "wrong-password",
        },
        createLoginRequest("203.0.113.2"),
        createResponse().response,
      ),
    );

    expect(knownError).toBeInstanceOf(
      UnauthorizedException,
    );
    expect(unknownError).toBeInstanceOf(
      UnauthorizedException,
    );
    expect(
      (knownError as Error).message,
    ).toBe(
      (unknownError as Error).message,
    );
    expect(
      (knownError as Error).message,
    ).toBe("Invalid credentials");
  });

  it("returns 429 after too many attempts from one IP", async () => {
    const {
      controller,
      admin,
      findUnique,
    } = await createContext();

    const clientIp = "203.0.113.50";

    findUnique.mockResolvedValue({
      ...admin,
    });

    for (
      let attempt = 0;
      attempt < LOGIN_RATE_LIMIT_IP_ATTEMPTS;
      attempt += 1
    ) {
      const error = await rejectionOf(
        controller.login(
          {
            email: `attempt${attempt}@example.com`,
            password: "wrong-password",
          },
          createLoginRequest(clientIp),
          createResponse().response,
        ),
      );

      expect(error).toBeInstanceOf(
        UnauthorizedException,
      );
    }

    findUnique.mockClear();

    const {
      response,
      setHeader,
    } = createResponse();
    const blocked = await rejectionOf(
      controller.login(
        {
          email: "blocked@example.com",
          password: "wrong-password",
        },
        createLoginRequest(clientIp),
        response,
      ),
    );

    expect(blocked).toBeInstanceOf(
      HttpException,
    );
    expect(
      (blocked as HttpException).getStatus(),
    ).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(setHeader).toHaveBeenCalledWith(
      "Retry-After",
      expect.any(String),
    );
    expect(findUnique).not.toHaveBeenCalled();

    const body = (
      blocked as HttpException
    ).getResponse() as Record<string, unknown>;

    expect(body.message).toMatch(
      /Too many login attempts/,
    );
    expect(
      body.retryAfterSeconds,
    ).toEqual(expect.any(Number));
    expect(
      JSON.stringify(body),
    ).not.toContain("blocked@example.com");
  });

  it("returns 429 after too many attempts against one account", async () => {
    const {
      controller,
      admin,
      findUnique,
    } = await createContext();

    for (
      let attempt = 0;
      attempt < LOGIN_RATE_LIMIT_ACCOUNT_ATTEMPTS;
      attempt += 1
    ) {
      const error = await rejectionOf(
        controller.login(
          {
            email: "  Admin@Example.COM ",
            password: "wrong-password",
          },
          createLoginRequest(
            `198.51.100.${attempt + 1}`,
          ),
          createResponse().response,
        ),
      );

      expect(error).toBeInstanceOf(
        UnauthorizedException,
      );
    }

    findUnique.mockClear();

    const { response, setHeader } =
      createResponse();
    const blocked = await rejectionOf(
      controller.login(
        {
          email: admin.email,
          password: "wrong-password",
        },
        createLoginRequest("198.51.100.200"),
        response,
      ),
    );

    expect(blocked).toBeInstanceOf(
      HttpException,
    );
    expect(
      (blocked as HttpException).getStatus(),
    ).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(setHeader).toHaveBeenCalledWith(
      "Retry-After",
      expect.any(String),
    );
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("issues a token bound to the stored password hash on success", async () => {
    const {
      controller,
      admin,
      login,
    } = await createContext();
    const { response, cookie } =
      createResponse();

    const result = await controller.login(
      {
        email: admin.email,
        password: VALID_PASSWORD,
      },
      createLoginRequest("203.0.113.60"),
      response,
    );

    expect(result).toEqual({
      id: admin.id,
      email: admin.email,
      name: admin.name,
      avatarUrl: admin.avatarUrl,
    });
    expect(login).toHaveBeenCalledWith({
      id: admin.id,
      email: admin.email,
      password: admin.password,
    });
    expect(cookie).toHaveBeenCalledWith(
      "spxcel_token",
      "signed-token",
      expect.objectContaining({
        httpOnly: true,
      }),
    );
  });
});

describe("AuthController password change", () => {
  it("preserves current-password verification", async () => {
    const {
      controller,
      update,
      login,
    } = await createContext();

    const error = await rejectionOf(
      controller.changePassword(
        {
          oldPassword: "wrong-password",
          newPassword: NEW_PASSWORD,
        },
        createAuthenticatedRequest(
          "203.0.113.70",
        ),
        createResponse().response,
      ),
    );

    expect(error).toBeInstanceOf(
      UnauthorizedException,
    );
    expect(update).not.toHaveBeenCalled();
    expect(login).not.toHaveBeenCalled();
  });

  it("rejects weak new passwords before hashing", async () => {
    const {
      controller,
      update,
      login,
    } = await createContext();

    const error = await rejectionOf(
      controller.changePassword(
        {
          oldPassword: VALID_PASSWORD,
          newPassword: "short",
        },
        createAuthenticatedRequest(
          "203.0.113.71",
        ),
        createResponse().response,
      ),
    );

    expect(error).toBeInstanceOf(
      BadRequestException,
    );
    expect(update).not.toHaveBeenCalled();
    expect(login).not.toHaveBeenCalled();
  });

  it("stores the new hash and replaces the caller's token", async () => {
    const {
      controller,
      admin,
      update,
      login,
    } = await createContext();
    const { response, cookie } =
      createResponse();

    const result =
      await controller.changePassword(
        {
          oldPassword: VALID_PASSWORD,
          newPassword: NEW_PASSWORD,
        },
        createAuthenticatedRequest(
          "203.0.113.72",
        ),
        response,
      );

    expect(result).toEqual({ ok: true });
    expect(update).toHaveBeenCalledTimes(1);

    const storedHash = (
      update.mock.calls[0][0] as {
        data: { password: string };
      }
    ).data.password;

    expect(storedHash).not.toBe(
      NEW_PASSWORD,
    );
    await expect(
      bcrypt.compare(
        NEW_PASSWORD,
        storedHash,
      ),
    ).resolves.toBe(true);
    expect(login).toHaveBeenCalledWith({
      id: admin.id,
      email: admin.email,
      password: storedHash,
    });
    expect(cookie).toHaveBeenCalledWith(
      "spxcel_token",
      "signed-token",
      expect.objectContaining({
        httpOnly: true,
      }),
    );
  });
});
