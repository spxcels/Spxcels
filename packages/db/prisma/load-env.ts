import { existsSync } from "node:fs";
import * as path from "node:path";
import * as dotenv from "dotenv";

/**
 * Finds the database package root from either source (`prisma/`) or compiled
 * (`dist/prisma/`) execution. Walking up to package.json keeps the intended
 * `packages/db/.env` path stable regardless of the output directory.
 */
function findPackageRoot(startDirectory: string): string {
  let currentDirectory = path.resolve(
    startDirectory,
  );

  while (true) {
    if (
      existsSync(
        path.join(currentDirectory, "package.json"),
      )
    ) {
      return currentDirectory;
    }

    const parentDirectory = path.dirname(
      currentDirectory,
    );

    if (parentDirectory === currentDirectory) {
      return path.resolve(startDirectory);
    }

    currentDirectory = parentDirectory;
  }
}

/**
 * Resolves the package-owned environment file for a module directory.
 *
 * Source execution (`packages/db/prisma`) and compiled execution
 * (`packages/db/dist/prisma`) both walk up to `packages/db/package.json`, so
 * both resolve to `packages/db/.env`.
 */
export function resolvePackageEnvPath(
  moduleDirectory: string,
): string {
  return path.resolve(
    findPackageRoot(moduleDirectory),
    ".env",
  );
}

/**
 * Resolves the environment file to load.
 *
 * The package-owned `.env` always wins when it exists. The current working
 * directory `.env` is the documented fallback for compiled scripts run
 * outside the package directory.
 */
export function resolveEnvPath(
  moduleDirectory: string,
  cwd: string = process.cwd(),
): string | undefined {
  return [
    resolvePackageEnvPath(moduleDirectory),
    path.resolve(cwd, ".env"),
  ].find((candidate) => existsSync(candidate));
}

export class EnvironmentConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EnvironmentConfigError";
  }
}

/**
 * Loads the exact environment file used by the database package.
 *
 * Precedence:
 * 1. Variables already present in `process.env` are never overwritten, so
 *    deployment environment values take precedence over file values.
 * 2. `packages/db/.env` is used when it exists.
 * 3. A `.env` file in the current working directory is an intentional fallback
 *    for compiled scripts run outside the package directory.
 */
export function loadEnv(): void {
  const envPath = resolveEnvPath(__dirname);

  if (envPath) {
    dotenv.config({
      path: envPath,
      quiet: true,
      override: false,
    });
  }
}

export function getRequiredDatabaseUrl(): string {
  const databaseUrl =
    process.env.DATABASE_URL?.trim();

  if (!databaseUrl) {
    throw new EnvironmentConfigError(
      "DATABASE_URL is required. Provide it through the deployment environment or a .env file (preferred: packages/db/.env).",
    );
  }

  return databaseUrl;
}
