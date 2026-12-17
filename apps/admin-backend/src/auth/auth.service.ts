import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../prisma/prisma.service";
import * as bcrypt from "bcrypt";

import { getJwtSecret } from "./jwt.config";
import { createPasswordFingerprint } from "./password-fingerprint";

interface AdminPayload {
  id: number;
  email: string;
  password: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  // ==================================================
  // 🔐 VALIDATE ADMIN CREDENTIALS
  // ==================================================
  async validateAdmin(email: string, password: string) {
    const admin = await this.prisma.admin.findUnique({
      where: { email },
    });

    if (!admin) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      admin.password
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException("Invalid email or password");
    }

    return {
      id: admin.id,
      email: admin.email,
      name: admin.name,
    };
  }

  // ==================================================
  // 🔑 LOGIN → CREATE JWT TOKEN
  // IMPORTANT FIX:
  // Return STRING token (not object)
  //
  // The token carries a keyed fingerprint of the stored bcrypt hash. When
  // the password changes, the hash changes and every previously issued token
  // fails verification. No schema migration or shared session store needed.
  // ==================================================
  login(admin: AdminPayload): string {
    const payload = {
      sub: admin.id,
      email: admin.email,
      pwdv: createPasswordFingerprint(
        admin.password,
        getJwtSecret(this.configService),
      ),
    };

    return this.jwtService.sign(payload);
  }
}
