import {
  BadRequestException,
  ValidationPipe,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import {
  json,
  urlencoded,
} from "express";

import { AppModule } from "./app.module";
import { validateCookieConfig } from "./auth/cookie.config";
import { PrismaService } from "./prisma/prisma.service";
import { getCorsOrigins } from "./security/cors.config";
import { createOriginCheckMiddleware } from "./security/origin-check.middleware";
import { getTrustProxySetting } from "./security/trust-proxy.config";
import {
  formatValidationIssues,
  summarizeValidationErrors,
} from "./utils/validation-errors";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule,
    {
      bodyParser: false,
    },
  );

  const configService = app.get(ConfigService);

  /* ==============================
     Security Configuration
  ============================== */

  validateCookieConfig(configService);

  /*
   * Resolve client IPs only through an explicitly trusted proxy hop.
   * Login rate limiting relies on req.ip, so this must be configured
   * before any request reaches the controllers.
   */
  app.set(
    "trust proxy",
    getTrustProxySetting(configService),
  );

  const corsOrigins = getCorsOrigins(configService);

  /* ==============================
     Body Parsers
  ============================== */

  app.use(
    json({
      limit: "10mb",
    }),
  );

  app.use(
    urlencoded({
      extended: true,
      limit: "10mb",
    }),
  );

  /* ==============================
     Cookie Parser
  ============================== */

  app.use(cookieParser());

  /* ==============================
     CORS
  ============================== */

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    methods: [
      "GET",
      "HEAD",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
    ],
    allowedHeaders: [
      "Content-Type",
      "Accept",
    ],
    maxAge: 60 * 60 * 24,
  });

  app.use(
    createOriginCheckMiddleware(corsOrigins),
  );

  /* ==============================
     Global Validation
  ============================== */

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,

      exceptionFactory: (
        validationErrors,
      ) => {
        const issues =
          summarizeValidationErrors(
            validationErrors,
          );

        if (issues.length > 0) {
          console.warn(
            `[validation] Rejected request. Invalid fields: ${formatValidationIssues(
              issues,
            )}`,
          );
        }

        const messages = [
          ...new Set(
            issues.flatMap(
              (issue) => issue.messages,
            ),
          ),
        ];

        return new BadRequestException({
          statusCode: 400,
          error: "Bad Request",
          message:
            messages.length > 0
              ? messages
              : ["Request validation failed"],
        });
      },
    }),
  );

  /* ==============================
     Prisma
  ============================== */

  const prisma =
    app.get(PrismaService);

  await prisma.$connect();

  await prisma.enableShutdownHooks(
    app,
  );

  /* ==============================
     Start Server
  ============================== */

  const port =
    process.env.PORT || 3000;

  await app.listen(port);

  console.log(
    `🚀 Backend running on http://localhost:${port}`,
  );
}

void bootstrap();