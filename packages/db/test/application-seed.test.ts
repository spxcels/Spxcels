import test from "node:test";
import assert from "node:assert/strict";
import type { PrismaClient } from "@prisma/client";

import seedApplicationData from "../prisma/seeds/application";

test("application data seeding never touches administrator records", async () => {
  const configKeys: string[] = [];
  const brandSlugs: string[] = [];
  let adminAccesses = 0;

  const client = {
    adminConfig: {
      upsert: async (args: {
        where: {
          key: string;
        };
      }) => {
        configKeys.push(args.where.key);
        return {};
      },
    },

    phoneBrand: {
      upsert: async (args: {
        where: {
          slug: string;
        };
      }) => {
        brandSlugs.push(args.where.slug);
        return {};
      },
    },

    get admin() {
      adminAccesses += 1;

      throw new Error(
        "Administrator records must not be accessed by application data seeding",
      );
    },
  } as unknown as PrismaClient;

  await seedApplicationData(client);

  assert.equal(adminAccesses, 0);

  assert.deepEqual(configKeys, [
    "SITE_NAME",
    "THEME",
    "AUTO_SCRAPE_ENABLED",
    "AUTO_MEDIA_ENABLED",
    "AUTO_AFFILIATE_ENABLED",
  ]);

  assert.deepEqual(brandSlugs, ["apple"]);
});
