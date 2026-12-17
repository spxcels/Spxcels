/// <reference types="jest" />

import { UnauthorizedException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";

import type { PrismaService } from "../prisma/prisma.service";
import { AuthService } from "./auth.service";
import { JwtStrategy } from "./jwt.strategy";

const JWT_SECRET = "test-jwt-secret-for-session-invalidation";

interface StoredAdmin {
  id: number;
  email: string;
  password: string;
}

interface VerifiedToken {
  sub: number;
  email: string;
  pwdv?: string;
  iat?: number;
  exp?: number;
}

function createConfigService(): ConfigService {
  return {
    get: jest.fn((key: string) => {
      if (key === "JWT_SECRET") {
        return JWT_SECRET;
      }

      return undefined;
    }),
  } as unknown as ConfigService;
}

function createPrisma(admin: StoredAdmin): {
  prisma: PrismaService;
  findUnique: jest.Mock;
} {
  const findUnique = jest.fn(
    (args: {
      where: { id?: number };
    }) => {
      return args.where.id === admin.id
        ? { ...admin }
        : null;
    },
  );

  const prisma = {
    admin: {
      findUnique,
    },
  } as unknown as PrismaService;

  return { prisma, findUnique };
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

describe("administrator session invalidation", () => {
  it("rejects tokens issued for an older password hash", async () => {
    const oldHash = await bcrypt.hash(
      "Old-Password-123!",
      4,
    );
    const newHash = await bcrypt.hash(
      "New-Password-123!",
      4,
    );

    const admin: StoredAdmin = {
      id: 7,
      email: "admin@example.com",
      password: oldHash,
    };

    const configService = createConfigService();
    const { prisma } = createPrisma(admin);
    const jwtService = new JwtService({
      secret: JWT_SECRET,
      signOptions: { expiresIn: "1h" },
    });
    const authService = new AuthService(
      prisma,
      jwtService,
      configService,
    );
    const strategy = new JwtStrategy(
      configService,
      prisma,
    );

    const oldToken = authService.login({
      id: admin.id,
      email: admin.email,
      password: oldHash,
    });
    const oldPayload =
      jwtService.verify<VerifiedToken>(
        oldToken,
      );

    await expect(
      strategy.validate(oldPayload),
    ).resolves.toEqual({
      id: admin.id,
      email: admin.email,
    });

    admin.password = newHash;

    await expect(
      strategy.validate(oldPayload),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    const newToken = authService.login({
      id: admin.id,
      email: admin.email,
      password: newHash,
    });

    await expect(
      strategy.validate(
        jwtService.verify<VerifiedToken>(
          newToken,
        ),
      ),
    ).resolves.toEqual({
      id: admin.id,
      email: admin.email,
    });
  });

  it("rejects legacy tokens without a password fingerprint", async () => {
    const passwordHash = await bcrypt.hash(
      "Old-Password-123!",
      4,
    );
    const admin: StoredAdmin = {
      id: 9,
      email: "admin@example.com",
      password: passwordHash,
    };

    const configService = createConfigService();
    const { prisma } = createPrisma(admin);
    const jwtService = new JwtService({
      secret: JWT_SECRET,
    });
    const strategy = new JwtStrategy(
      configService,
      prisma,
    );

    const legacyToken = jwtService.sign({
      sub: admin.id,
      email: admin.email,
    });

    const error = await rejectionOf(
      strategy.validate(
        jwtService.verify<VerifiedToken>(
          legacyToken,
        ),
      ),
    );

    expect(error).toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it("rejects a token whose fingerprint was tampered with", async () => {
    const passwordHash = await bcrypt.hash(
      "Old-Password-123!",
      4,
    );
    const admin: StoredAdmin = {
      id: 11,
      email: "admin@example.com",
      password: passwordHash,
    };

    const configService = createConfigService();
    const { prisma } = createPrisma(admin);
    const jwtService = new JwtService({
      secret: JWT_SECRET,
    });
    const strategy = new JwtStrategy(
      configService,
      prisma,
    );

    const token = jwtService.sign({
      sub: admin.id,
      email: admin.email,
      pwdv: "not-the-right-fingerprint",
    });

    const error = await rejectionOf(
      strategy.validate(
        jwtService.verify<VerifiedToken>(
          token,
        ),
      ),
    );

    expect(error).toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
