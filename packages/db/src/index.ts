import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pkg from "pg";

const { Pool } = pkg;

/* ===============================
   PostgreSQL Pool
=============================== */
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
});

/* ===============================
   Prisma Adapter
=============================== */
const adapter = new PrismaPg(pool);

/* ===============================
   Global Prisma (dev-safe)
=============================== */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/* ===============================
   Shared Prisma Instance
=============================== */
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "warn", "error"]
        : ["warn", "error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/* ===============================
   Script Shutdown Helper
=============================== */
export async function disconnectPrisma(): Promise<void> {
  try {
    await prisma.$disconnect();
  } finally {
    await pool.end();
  }
}

/* ===============================
   EXPORTS
=============================== */
export default prisma;
export * from "@prisma/client";