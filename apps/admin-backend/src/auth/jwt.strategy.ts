import {
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy, ExtractJwt } from "passport-jwt";
import type { Request } from "express";

import { PrismaService } from "../prisma/prisma.service";
import { getJwtSecret } from "./jwt.config";
import {
  createPasswordFingerprint,
  passwordFingerprintsMatch,
} from "./password-fingerprint";

interface JwtPayload {
  sub: number;
  email: string;
  pwdv?: string;
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly jwtSecret: string;

  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request | undefined): string | null => {
          const cookieName =
            configService.get<string>("COOKIE_NAME") ??
            "spxcel_token";

          const cookies = req?.cookies as
            | Record<string, unknown>
            | undefined;

          const token = cookies?.[cookieName];

          return typeof token === "string"
            ? token
            : null;
        },
      ]),

      ignoreExpiration: false,

      secretOrKey: getJwtSecret(configService),
    });

    this.jwtSecret = getJwtSecret(configService);
  }

  async validate(payload: JwtPayload) {
    if (
      typeof payload.sub !== "number" ||
      typeof payload.pwdv !== "string"
    ) {
      throw new UnauthorizedException(
        "Invalid or expired token",
      );
    }

    const admin = await this.prisma.admin.findUnique({
      where: {
        id: payload.sub,
      },
      select: {
        id: true,
        email: true,
        password: true,
      },
    });

    if (!admin) {
      throw new UnauthorizedException(
        "Invalid or expired token",
      );
    }

    const expectedFingerprint =
      createPasswordFingerprint(
        admin.password,
        this.jwtSecret,
      );

    if (
      !passwordFingerprintsMatch(
        expectedFingerprint,
        payload.pwdv,
      )
    ) {
      throw new UnauthorizedException(
        "Invalid or expired token",
      );
    }

    return {
      id: admin.id,
      email: admin.email,
    };
  }
}
