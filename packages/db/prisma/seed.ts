import {
  EnvironmentConfigError,
  getRequiredDatabaseUrl,
  loadEnv,
} from "./load-env";

loadEnv();

async function main(): Promise<void> {
  process.env.DATABASE_URL =
    getRequiredDatabaseUrl();

  const { prisma, disconnectPrisma } =
    await import("../src");

  const { default: seedApplicationData } =
    await import("./seeds/application");

  try {
    console.log(
      "🌱 Starting application data seed process...\n",
    );

    console.log(
      "ℹ️  Administrator bootstrap is separate; use `pnpm bootstrap:admin`.\n",
    );

    await seedApplicationData(prisma);

    console.log(
      "\n✅ Application data seeded successfully!",
    );
  } finally {
    await disconnectPrisma();
  }
}

void main().catch((error: unknown) => {
  const message =
    error instanceof EnvironmentConfigError
      ? error.message
      : "Application data seed failed.";

  console.error(`\n❌ ${message}`);
  process.exitCode = 1;
});
