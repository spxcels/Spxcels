import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { performance } from "node:perf_hooks";
import { PrismaService } from "../prisma/prisma.service";
import { assertStrongAdminPassword } from "../auth/password-policy";
import { UpdateProfileDto } from "./dto";
import * as bcrypt from "bcrypt";

const SAFE_PROFILE_SELECT = {
  id: true,
  email: true,
  name: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
} as const;

const DATABASE_PROVIDER = "PostgreSQL";
const DATABASE_STATUS_TIMEOUT_MS = 3_000;

export interface DatabaseStatus {
  provider: typeof DATABASE_PROVIDER;
  connected: boolean;
  latencyMs: number | null;
  checkedAt: string;
}

function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Database check timed out"));
    }, timeoutMs);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(
          error instanceof Error
            ? error
            : new Error("Database check failed"),
        );
      },
    );
  });
}

interface ProfileUpdateData {
  name?: string;
  email?: string;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  /*
   * Lightweight, read-only connectivity check for the PostgreSQL
   * database used by Prisma. No connection details or driver errors
   * are returned to the caller.
   */
  async getDatabaseStatus(): Promise<DatabaseStatus> {
    const startedAt = performance.now();

    try {
      await withTimeout(
        this.prisma.$queryRaw`SELECT 1`,
        DATABASE_STATUS_TIMEOUT_MS,
      );

      const latencyMs = Math.max(
        0,
        Math.round(performance.now() - startedAt),
      );

      return {
        provider: DATABASE_PROVIDER,
        connected: true,
        latencyMs,
        checkedAt: new Date().toISOString(),
      };
    } catch {
      return {
        provider: DATABASE_PROVIDER,
        connected: false,
        latencyMs: null,
        checkedAt: new Date().toISOString(),
      };
    }
  }

  /*
   * Update the signed-in administrator's display name and/or email.
   *
   * Email is trimmed only, matching the existing login flow which
   * trims the address without changing its case.
   */
  async updateProfile(userId: number, dto: UpdateProfileDto) {
    const admin = await this.prisma.admin.findUnique({
      where: { id: userId },
    });

    if (!admin) {
      throw new UnauthorizedException("User not found");
    }

    const name = dto.name?.trim();
    const email = dto.email?.trim();

    if (name === undefined && email === undefined) {
      throw new BadRequestException(
        "Provide a display name or email address to update",
      );
    }

    const data: ProfileUpdateData = {};

    if (name !== undefined && name !== admin.name) {
      data.name = name;
    }

    if (email !== undefined && email !== admin.email) {
      if (!dto.currentPassword) {
        throw new BadRequestException(
          "Current password is required to change email",
        );
      }

      const isMatch = await bcrypt.compare(
        dto.currentPassword,
        admin.password,
      );

      if (!isMatch) {
        throw new BadRequestException(
          "Current password is incorrect",
        );
      }

      const existing = await this.prisma.admin.findUnique({
        where: { email },
      });

      if (existing && existing.id !== admin.id) {
        throw new ConflictException(
          "Email is already in use",
        );
      }

      data.email = email;
    }

    if (data.name === undefined && data.email === undefined) {
      throw new BadRequestException(
        "No profile changes were provided",
      );
    }

    try {
      return await this.prisma.admin.update({
        where: { id: admin.id },
        data,
        select: SAFE_PROFILE_SELECT,
      });
    } catch (error) {
      // The pre-check above covers normal duplicate emails; this
      // also handles a concurrent insert between the check and update.
      if (isUniqueConstraintError(error)) {
        throw new ConflictException(
          "Email is already in use",
        );
      }

      throw error;
    }
  }

  async changePassword(
    userId: number,
    oldPassword: string,
    newPassword: string
  ) {
    const user = await this.prisma.admin.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new BadRequestException("User not found");
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      throw new BadRequestException("Old password is incorrect");
    }

    assertStrongAdminPassword(newPassword);

    const hashed = await bcrypt.hash(newPassword, 10);

    await this.prisma.admin.update({
      where: { id: userId },
      data: { password: hashed }
    });

    return { success: true, message: "Password changed successfully" };
  }
}
