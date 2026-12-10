import {
  BadRequestException,
  ValidationPipe,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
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

async function bootstrap() {
  const app = await NestFactory.create(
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
        console.log(
          "\n========== VALIDATION ERRORS ==========",
        );

        console.dir(
          validationErrors,
          {
            depth: null,
          },
        );

        return new BadRequestException(
          validationErrors,
        );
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