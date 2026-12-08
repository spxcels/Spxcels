import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy, ExtractJwt } from "passport-jwt";
import type { Request } from "express";

import { getJwtSecret } from "./jwt.config";

interface JwtPayload {
  sub: number;
  email: string;
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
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
  }

  validate(payload: JwtPayload) {
    return {
      id: payload.sub,
      email: payload.email,
    };
  }
}
