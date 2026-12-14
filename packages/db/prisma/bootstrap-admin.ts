import {
  AdminBootstrapConfigError,
  bootstrapAdmin,
  resolveAdminBootstrapConfig,
} from "./seeds/admin";

import {
  EnvironmentConfigError,
  getRequiredDatabaseUrl,
  loadEnv,
} from "./load-env";

loadEnv();

async function main(): Promise<void> {
  // Resolve and validate configuration before importing the Prisma client so
  // missing or weak credentials fail without opening a database connection.
  const config = resolveAdminBootstrapConfig();

  process.env.DATABASE_URL =
    getRequiredDatabaseUrl();

  const { prisma, disconnectPrisma } =
    await import("../src");

  try {
    const result = await bootstrapAdmin(
      prisma,
      config,
    );

    if (result.status === "conflict") {
      console.error(`⚠️  ${result.message}`);
      process.exitCode = 1;
      return;
    }

    console.log(`✅ ${result.message}`);
  } finally {
    await disconnectPrisma();
  }
}

void main().catch((error: unknown) => {
  const isKnownError =
    error instanceof AdminBootstrapConfigError ||
    error instanceof EnvironmentConfigError;

  const message = isKnownError
    ? error.message
    : "Admin bootstrap failed unexpectedly.";

  console.error(`❌ ${message}`);
  process.exitCode = 1;
});
