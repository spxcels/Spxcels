import {
  Controller,
  Post,
  Body,
  Res,
  HttpCode,
  HttpException,
  HttpStatus,
  UnauthorizedException,
  UseGuards,
  Req,
  Get,
  Patch,
} from "@nestjs/common";

import { ConfigService } from "@nestjs/config";

import type {
  Request,
  Response,
} from "express";

import { AuthService } from "./auth.service";
import { PrismaService } from "../prisma/prisma.service";
import { JwtAuthGuard } from "./jwt-auth.guard";
import {
  getCookieClearOptions,
  getCookieName,
  getCookieOptions,
} from "./cookie.config";
import { ChangePasswordDto } from "./dto/change-password.dto";
import {
  getLoginClientIp,
  LoginRateLimiter,
  normalizeLoginEmail,
} from "./login-rate-limit";
import { assertStrongAdminPassword } from "./password-policy";

import type { AuthenticatedRequest } from "../types/auth-request";

import {
  IsEmail,
  IsString,
  MinLength,
} from "class-validator";

import * as bcrypt from "bcrypt";

/* =====================================================
   DTOs
===================================================== */

class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(1)
  password!: string;
}

/*
 * A fixed bcrypt hash used only to keep the unknown-email login path as
 * expensive as the known-email path. This prevents response timing from
 * revealing whether an administrator account exists.
 */
const DUMMY_PASSWORD_HASH =
  "$2b$10$QSlwPotrv7aAJmPLWWNbXeDLSetdld1ZKDTGqbGgAH35jg8UQYqUy";

/* =====================================================
   CONTROLLER
===================================================== */

@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly loginRateLimiter: LoginRateLimiter,
  ) {}

  /* =====================================================
     LOGIN
  ===================================================== */

  @HttpCode(200)
  @Post("login")
  async login(
    @Body() body: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { email, password } = body;
    const normalizedEmail =
      normalizeLoginEmail(email);

    const rateLimit =
      this.loginRateLimiter.checkAndConsume(
        getLoginClientIp(req),
        normalizedEmail,
      );

    if (!rateLimit.allowed) {
      const retryAfterSeconds = Math.max(
        1,
        rateLimit.retryAfterSeconds,
      );

      res.setHeader(
        "Retry-After",
        String(retryAfterSeconds),
      );

      throw new HttpException(
        {
          statusCode:
            HttpStatus.TOO_MANY_REQUESTS,
          error: "Too Many Requests",
          message:
            "Too many login attempts. Please try again later.",
          retryAfterSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const admin =
      await this.prisma.admin.findUnique({
        where: {
          email,
        },
      });

    /*
     * Always run bcrypt, even for an unknown email, so the response time
     * cannot be used to enumerate administrator accounts.
     */
    const passwordMatch =
      await bcrypt.compare(
        password,
        admin?.password ??
          DUMMY_PASSWORD_HASH,
      );

    if (!admin || !passwordMatch) {
      throw new UnauthorizedException(
        "Invalid credentials",
      );
    }

    this.loginRateLimiter.resetAccount(
      normalizedEmail,
    );

    const token =
      this.authService.login({
        id: admin.id,
        email: admin.email,
        password: admin.password,
      });

    /* =================================================
       AUTH COOKIE

       Cookie security is resolved from ConfigService so
       local HTTP development and production HTTPS can use
       different settings without changing this controller.
    ================================================= */

    res.cookie(
      getCookieName(this.configService),
      token,
      getCookieOptions(this.configService),
    );

    return {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      avatarUrl: admin.avatarUrl,
    };
  }

  /* =====================================================
     AUTH ME
  ===================================================== */

  @UseGuards(JwtAuthGuard)
  @Get("me")
  async me(
    @Req()
    req: AuthenticatedRequest,
  ) {
    const admin =
      await this.prisma.admin.findUnique({
        where: {
          id: req.user.id,
        },

        select: {
          id: true,
          email: true,
          name: true,
          avatarUrl: true,
          createdAt: true,
          updatedAt: true,
        },
      });

    if (!admin) {
      throw new UnauthorizedException(
        "User not found",
      );
    }

    return admin;
  }

  /* =====================================================
     CHANGE PASSWORD
  ===================================================== */

  @UseGuards(JwtAuthGuard)
  @Patch("change-password")
  async changePassword(
    @Body()
    body: ChangePasswordDto,

    @Req()
    req: AuthenticatedRequest,

    @Res({ passthrough: true })
    res: Response,
  ) {
    const {
      oldPassword,
      newPassword,
    } = body;

    const admin =
      await this.prisma.admin.findUnique({
        where: {
          id: req.user.id,
        },
      });

    if (!admin) {
      throw new UnauthorizedException(
        "User not found",
      );
    }

    const oldMatch =
      await bcrypt.compare(
        oldPassword,
        admin.password,
      );

    if (!oldMatch) {
      throw new UnauthorizedException(
        "Incorrect old password",
      );
    }

    /*
     * The DTO also enforces this policy. Calling the shared assertion here
     * keeps direct service usage protected as well.
     */
    assertStrongAdminPassword(newPassword);

    const hashedPassword =
      await bcrypt.hash(
        newPassword,
        10,
      );

    await this.prisma.admin.update({
      where: {
        id: admin.id,
      },

      data: {
        password: hashedPassword,
      },
    });

    /*
     * The password hash changed, so every token carrying the old password
     * fingerprint is now invalid. Replace only the caller's cookie with a
     * token bound to the new hash; other sessions must log in again.
     */
    const token =
      this.authService.login({
        id: admin.id,
        email: admin.email,
        password: hashedPassword,
      });

    res.cookie(
      getCookieName(this.configService),
      token,
      getCookieOptions(this.configService),
    );

    return {
      ok: true,
    };
  }

  /* =====================================================
     LOGOUT
  ===================================================== */

  @Post("logout")
  logout(
    @Res({ passthrough: true })
    res: Response,
  ) {
    res.clearCookie(
      getCookieName(this.configService),
      getCookieClearOptions(this.configService),
    );

    return {
      ok: true,
    };
  }
}