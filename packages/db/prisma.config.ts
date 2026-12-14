import { defineConfig } from "prisma/config";
import * as path from "path";
import * as dotenv from "dotenv";

// Prisma and the package database scripts load this exact environment file.
dotenv.config({
  path: path.resolve(__dirname, ".env"),
  quiet: true,
});

// Prisma only needs the datasource URL for commands that connect to the
// database. Omitting it lets `prisma generate` (including postinstall) work
// without DATABASE_URL, while migration and introspection commands still fail
// with Prisma's required-URL error when it is missing.
const databaseUrl =
  process.env.DATABASE_URL?.trim();

export default defineConfig({
  schema: "./prisma/schema.prisma",

  ...(databaseUrl
    ? {
        datasource: {
          url: databaseUrl,
        },
      }
    : {}),

  migrations: {
    path: "prisma/migrations",
    seed: "tsx ./prisma/seed.ts",
  },
});
