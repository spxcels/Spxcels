import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const databasePackageDir = resolve(
  __dirname,
  "..",
);

const repositoryRoot = resolve(
  databasePackageDir,
  "../..",
);

interface PackageJsonShape {
  scripts?: Record<string, string>;
  prisma?: unknown;
}

function readJson(
  filePath: string,
): PackageJsonShape {
  return JSON.parse(
    readFileSync(filePath, "utf8"),
  ) as PackageJsonShape;
}

test("database scripts provide development and production migration commands", () => {
  const databasePackage = readJson(
    resolve(
      databasePackageDir,
      "package.json",
    ),
  );

  assert.match(
    databasePackage.scripts?.[
      "migrate:dev"
    ] ?? "",
    /prisma migrate dev/,
  );

  assert.match(
    databasePackage.scripts?.[
      "migrate:deploy"
    ] ?? "",
    /prisma migrate deploy/,
  );

  assert.equal(
    databasePackage.scripts?.[
      "bootstrap:admin"
    ],
    "tsx ./prisma/bootstrap-admin.ts",
  );

  assert.match(
    databasePackage.scripts?.seed ?? "",
    /prisma db seed/,
  );

  assert.equal(
    databasePackage.prisma,
    undefined,
  );
});

test("root Prisma proxy and production scripts resolve correctly", () => {
  const rootPackage = readJson(
    resolve(
      repositoryRoot,
      "package.json",
    ),
  );

  assert.equal(
    rootPackage.scripts?.prisma,
    "pnpm -F @spxcel/db exec prisma",
  );

  assert.equal(
    rootPackage.scripts?.[
      "migrate:deploy"
    ],
    "pnpm -F @spxcel/db migrate:deploy",
  );

  assert.equal(
    rootPackage.scripts?.[
      "bootstrap:admin"
    ],
    "pnpm -F @spxcel/db bootstrap:admin",
  );
});

test("Prisma seed points to application data, not admin bootstrap", () => {
  const prismaConfig = readFileSync(
    resolve(
      databasePackageDir,
      "prisma.config.ts",
    ),
    "utf8",
  );

  assert.match(
    prismaConfig,
    /seed:\s*"tsx \.\/prisma\/seed\.ts"/,
  );

  assert.doesNotMatch(
    prismaConfig,
    /bootstrap-admin/,
  );

  const seedEntrypoint = readFileSync(
    resolve(
      databasePackageDir,
      "prisma/seed.ts",
    ),
    "utf8",
  );

  assert.doesNotMatch(
    seedEntrypoint,
    /seeds\/admin/,
  );

  assert.match(
    seedEntrypoint,
    /seedApplicationData/,
  );
});
