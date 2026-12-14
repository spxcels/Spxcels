import type { PrismaClient } from "@prisma/client";

import seedAdminConfig from "./adminConfig";
import seedPhones from "./phones";

/**
 * Seeds application/demo data only.
 *
 * Administrator accounts are intentionally excluded. Use the explicit
 * `bootstrap-admin.ts` entrypoint for first-administrator bootstrap.
 */
export default async function seedApplicationData(
  prisma: PrismaClient,
): Promise<void> {
  await seedAdminConfig(prisma);
  await seedPhones(prisma);
}
