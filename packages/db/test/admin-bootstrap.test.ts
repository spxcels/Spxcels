import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import bcrypt from "bcryptjs";
import type { PrismaClient } from "@prisma/client";

import {
  AdminBootstrapConfigError,
  bootstrapAdmin,
  resolveAdminBootstrapConfig,
  type AdminBootstrapConfig,
} from "../prisma/seeds/admin";

import {
  EnvironmentConfigError,
  getRequiredDatabaseUrl,
  loadEnv,
  resolveEnvPath,
  resolvePackageEnvPath,
} from "../prisma/load-env";

// These tests use an in-memory mock that serializes advisory-lock acquisition.
// They verify bootstrapAdmin's lock/transaction ordering, but they do not
// exercise real PostgreSQL concurrency.
const STRONG_PASSWORD = "Str0ng!Passw0rd";

function validConfig(
  overrides: Partial<AdminBootstrapConfig> = {},
): AdminBootstrapConfig {
  return {
    email: "admin@example.com",
    password: STRONG_PASSWORD,
    name: "Test Admin",
    ...overrides,
  };
}

interface MockAdminRecord {
  id: number;
  email: string;
  password: string;
  name: string | null;
}

interface MockDatabase {
  admins: MockAdminRecord[];
  nextId: number;
  operationLog: string[];
  lockAcquisitions: number;
  lockReleases: number;
  acquireLock: () => Promise<() => void>;
}

interface MockCalls {
  transaction: number;
  lock: number;
  findFirst: number;
  create: number;
  update: number;
  delete: number;
  lockReleases: number;
  operations: string[];
  lockQueries: Array<{
    sql: string;
    parameters: unknown[];
  }>;
  findFirstResults: Array<{
    id: number;
    email: string;
  } | null>;
  createData?: {
    email: string;
    password: string;
    name: string | null;
  };
}

interface MockTransactionState {
  releaseLock?: () => void;
  pendingAdmins: MockAdminRecord[];
}

function createMockDatabase(
  initialAdmins: MockAdminRecord[] = [],
): MockDatabase {
  let lockTail = Promise.resolve();

  const database: MockDatabase = {
    admins: initialAdmins.map((admin) => ({
      ...admin,
    })),
    nextId:
      initialAdmins.reduce(
        (max, admin) => Math.max(max, admin.id),
        0,
      ) + 1,
    operationLog: [],
    lockAcquisitions: 0,
    lockReleases: 0,

    acquireLock: async () => {
      database.lockAcquisitions += 1;

      let releaseGate!: () => void;
      const gate = new Promise<void>((resolve) => {
        releaseGate = resolve;
      });
      const previous = lockTail;
      lockTail = previous.then(() => gate);

      await previous;

      let released = false;

      return () => {
        if (released) {
          return;
        }

        released = true;
        database.lockReleases += 1;
        releaseGate();
      };
    },
  };

  return database;
}

function createMockAdminClient(
  options: {
    database?: MockDatabase;
    label?: string;
    existing?: {
      id: number;
      email: string;
      password?: string;
      name?: string | null;
    } | null;
    createError?: unknown;
    afterCreateError?: unknown;
    findFirstError?: unknown;
    onLockAcquired?: () => void;
  } = {},
) {
  const label = options.label ?? "client";
  const database =
    options.database ??
    createMockDatabase(
      options.existing
        ? [
            {
              id: options.existing.id,
              email: options.existing.email,
              password:
                options.existing.password ??
                "existing-password-hash",
              name: options.existing.name ?? null,
            },
          ]
        : [],
    );

  const calls: MockCalls = {
    transaction: 0,
    lock: 0,
    findFirst: 0,
    create: 0,
    update: 0,
    delete: 0,
    lockReleases: 0,
    operations: [],
    lockQueries: [],
    findFirstResults: [],
  };

  function createTransactionClient(
    state: MockTransactionState,
  ) {
    return {
      $queryRaw: async (
        strings: TemplateStringsArray,
        ...parameters: unknown[]
      ) => {
        calls.lock += 1;
        calls.operations.push("lock");
        calls.lockQueries.push({
          sql: strings.join("?"),
          parameters,
        });
        database.operationLog.push(
          `${label}:lock`,
        );

        state.releaseLock =
          await database.acquireLock();

        calls.operations.push("lock-acquired");
        database.operationLog.push(
          `${label}:lock-acquired`,
        );
        options.onLockAcquired?.();

        return [{ lockAcquired: "" }];
      },

      $executeRaw: async () => {
        throw new Error(
          "$executeRaw must not be used to acquire the advisory lock",
        );
      },

      admin: {
        findFirst: async () => {
          calls.findFirst += 1;
          calls.operations.push("findFirst");
          database.operationLog.push(
            `${label}:findFirst`,
          );

          if (
            options.findFirstError !== undefined
          ) {
            throw options.findFirstError;
          }

          const existing =
            database.admins[0] ?? null;

          calls.findFirstResults.push(
            existing
              ? {
                  id: existing.id,
                  email: existing.email,
                }
              : null,
          );

          return existing;
        },

        create: async (args: {
          data: {
            email: string;
            password: string;
            name: string | null;
          };
        }) => {
          calls.create += 1;
          calls.operations.push("create");
          database.operationLog.push(
            `${label}:create`,
          );
          calls.createData = args.data;

          if (options.createError !== undefined) {
            throw options.createError;
          }

          const admin: MockAdminRecord = {
            id: database.nextId,
            ...args.data,
          };

          database.nextId += 1;
          state.pendingAdmins.push(admin);

          if (
            options.afterCreateError !== undefined
          ) {
            throw options.afterCreateError;
          }

          return {
            id: admin.id,
            email: admin.email,
          };
        },

        update: async () => {
          calls.update += 1;
          throw new Error(
            "admin.update must not be called during bootstrap",
          );
        },

        delete: async () => {
          calls.delete += 1;
          throw new Error(
            "admin.delete must not be called during bootstrap",
          );
        },
      },
    };
  }

  const client = {
    $transaction: async (
      callback: (
        tx: ReturnType<
          typeof createTransactionClient
        >,
      ) => Promise<unknown>,
    ): Promise<unknown> => {
      calls.transaction += 1;
      calls.operations.push("transaction");

      const state: MockTransactionState = {
        pendingAdmins: [],
      };
      const tx = createTransactionClient(state);

      try {
        const result = await callback(tx);
        database.admins.push(
          ...state.pendingAdmins,
        );
        calls.operations.push("commit");
        database.operationLog.push(
          `${label}:commit`,
        );
        return result;
      } catch (error) {
        calls.operations.push("rollback");
        database.operationLog.push(
          `${label}:rollback`,
        );
        throw error;
      } finally {
        if (state.releaseLock) {
          state.releaseLock();
          calls.lockReleases += 1;
          calls.operations.push("unlock");
          database.operationLog.push(
            `${label}:unlock`,
          );
        }
      }
    },

    admin: {
      findFirst: async () => {
        throw new Error(
          "admin.findFirst must run inside a transaction",
        );
      },

      create: async () => {
        throw new Error(
          "admin.create must run inside a transaction",
        );
      },

      update: async () => {
        calls.update += 1;
        throw new Error(
          "admin.update must not be called during bootstrap",
        );
      },

      delete: async () => {
        calls.delete += 1;
        throw new Error(
          "admin.delete must not be called during bootstrap",
        );
      },
    },

    $queryRaw: async () => {
      throw new Error(
        "advisory lock must be acquired inside a transaction",
      );
    },

    $executeRaw: async () => {
      throw new Error(
        "advisory lock must be acquired inside a transaction",
      );
    },
  } as unknown as PrismaClient;

  return {
    client,
    calls,
    database,
  };
}

test("missing ADMIN_EMAIL fails safely", () => {
  assert.throws(
    () =>
      resolveAdminBootstrapConfig({
        ADMIN_PASSWORD: STRONG_PASSWORD,
      }),
    {
      name: "AdminBootstrapConfigError",
      message: /ADMIN_EMAIL is required/,
    },
  );
});

test("missing ADMIN_PASSWORD fails safely", () => {
  assert.throws(
    () =>
      resolveAdminBootstrapConfig({
        ADMIN_EMAIL: "admin@example.com",
      }),
    {
      name: "AdminBootstrapConfigError",
      message: /ADMIN_PASSWORD is required/,
    },
  );
});

test("whitespace-only credentials are rejected", () => {
  assert.throws(
    () =>
      resolveAdminBootstrapConfig({
        ADMIN_EMAIL: "   ",
        ADMIN_PASSWORD: STRONG_PASSWORD,
      }),
    /ADMIN_EMAIL is required/,
  );

  assert.throws(
    () =>
      resolveAdminBootstrapConfig({
        ADMIN_EMAIL: "admin@example.com",
        ADMIN_PASSWORD: "    ",
      }),
    /ADMIN_PASSWORD is required/,
  );
});

test("invalid email addresses are rejected", () => {
  assert.throws(
    () =>
      resolveAdminBootstrapConfig({
        ADMIN_EMAIL: "not-an-email",
        ADMIN_PASSWORD: STRONG_PASSWORD,
      }),
    /ADMIN_EMAIL must be a valid email address/,
  );
});

test("weak passwords are rejected", () => {
  assert.throws(
    () =>
      resolveAdminBootstrapConfig({
        ADMIN_EMAIL: "admin@example.com",
        ADMIN_PASSWORD: "short",
      }),
    /at least 12 characters/,
  );

  assert.throws(
    () =>
      resolveAdminBootstrapConfig({
        ADMIN_EMAIL: "admin@example.com",
        ADMIN_PASSWORD: "lowercase123",
      }),
    /at least three of/,
  );

  assert.throws(
    () =>
      resolveAdminBootstrapConfig({
        ADMIN_EMAIL: "admin@example.com",
        ADMIN_PASSWORD: "password123!",
      }),
    /too common/,
  );
});

test("passwords with leading or trailing whitespace are rejected", () => {
  const paddedPasswords = [
    ` ${STRONG_PASSWORD}`,
    `${STRONG_PASSWORD} `,
    ` ${STRONG_PASSWORD} `,
  ];

  for (const password of paddedPasswords) {
    assert.throws(
      () =>
        resolveAdminBootstrapConfig({
          ADMIN_EMAIL: "admin@example.com",
          ADMIN_PASSWORD: password,
        }),
      /ADMIN_PASSWORD must not have leading or trailing whitespace/,
    );
  }
});

test("passwords that would be truncated by bcrypt are rejected", () => {
  const maxLengthPassword =
    `Aa1!${"x".repeat(68)}`;

  assert.equal(
    Buffer.byteLength(maxLengthPassword, "utf8"),
    72,
  );

  const config = resolveAdminBootstrapConfig({
    ADMIN_EMAIL: "admin@example.com",
    ADMIN_PASSWORD: maxLengthPassword,
  });

  assert.equal(config.password, maxLengthPassword);

  assert.throws(
    () =>
      resolveAdminBootstrapConfig({
        ADMIN_EMAIL: "admin@example.com",
        ADMIN_PASSWORD: `${maxLengthPassword}x`,
      }),
    /at most 72 bytes/,
  );

  const multibytePassword =
    `Aa1!${"é".repeat(35)}`;

  assert.equal(
    multibytePassword.length < 72,
    true,
  );
  assert.equal(
    Buffer.byteLength(multibytePassword, "utf8"),
    74,
  );

  assert.throws(
    () =>
      resolveAdminBootstrapConfig({
        ADMIN_EMAIL: "admin@example.com",
        ADMIN_PASSWORD: multibytePassword,
      }),
    /at most 72 bytes/,
  );
});

test("valid bootstrap configuration is normalized without fallbacks", () => {
  const config = resolveAdminBootstrapConfig({
    ADMIN_EMAIL: "  admin@example.com  ",
    ADMIN_PASSWORD: STRONG_PASSWORD,
    ADMIN_NAME: "  Jane Admin  ",
  });

  assert.deepEqual(config, {
    email: "admin@example.com",
    password: STRONG_PASSWORD,
    name: "Jane Admin",
  });

  const withoutName = resolveAdminBootstrapConfig({
    ADMIN_EMAIL: "admin@example.com",
    ADMIN_PASSWORD: STRONG_PASSWORD,
    ADMIN_NAME: "   ",
  });

  assert.equal(withoutName.name, null);
});

test("administrator email is normalized to lowercase", () => {
  for (const input of [
    "ADMIN@EXAMPLE.COM",
    "AdMiN@ExAmPlE.CoM",
    "  Admin@Example.COM  ",
  ]) {
    const config = resolveAdminBootstrapConfig({
      ADMIN_EMAIL: input,
      ADMIN_PASSWORD: STRONG_PASSWORD,
    });

    assert.equal(config.email, "admin@example.com");
  }
});

test("bootstrap stores mixed-case administrator email in lowercase", async () => {
  const { client, calls, database } =
    createMockAdminClient();

  const result = await bootstrapAdmin(
    client,
    validConfig({
      email: "AdMiN@ExAmPlE.CoM",
    }),
  );

  assert.equal(result.status, "created");
  assert.equal(
    calls.createData?.email,
    "admin@example.com",
  );
  assert.equal(
    database.admins[0].email,
    "admin@example.com",
  );
});

test("first administrator can be created through explicit bootstrap", async () => {
  const { client, calls, database } =
    createMockAdminClient();

  const result = await bootstrapAdmin(
    client,
    validConfig(),
  );

  assert.equal(result.status, "created");
  assert.equal(calls.transaction, 1);
  assert.equal(calls.lock, 1);
  assert.equal(calls.lockQueries.length, 1);
  assert.match(
    calls.lockQueries[0].sql,
    /pg_advisory_xact_lock/,
  );
  assert.match(
    calls.lockQueries[0].sql,
    /::text/,
  );
  assert.equal(
    calls.lockQueries[0].parameters.length,
    1,
  );
  assert.equal(
    calls.lockQueries[0].parameters[0],
    0x53505843454c4144n,
  );
  assert.ok(
    calls.operations.indexOf("lock-acquired") <
      calls.operations.indexOf("findFirst"),
  );
  assert.equal(calls.findFirst, 1);
  assert.deepEqual(calls.findFirstResults, [null]);
  assert.equal(calls.create, 1);
  assert.equal(calls.update, 0);
  assert.equal(calls.delete, 0);
  assert.equal(calls.lockReleases, 1);
  assert.ok(calls.createData);

  assert.equal(
    calls.createData.email,
    "admin@example.com",
  );
  assert.equal(
    calls.createData.name,
    "Test Admin",
  );

  assert.notEqual(
    calls.createData.password,
    STRONG_PASSWORD,
  );
  assert.equal(
    await bcrypt.compare(
      STRONG_PASSWORD,
      calls.createData.password,
    ),
    true,
  );

  assert.equal(database.admins.length, 1);
  assert.equal(
    database.admins[0].email,
    "admin@example.com",
  );

  assert.equal(
    result.message.includes(STRONG_PASSWORD),
    false,
  );
});

test("existing administrator is not overwritten", async () => {
  const existing = {
    id: 7,
    email: "ADMIN@example.com",
    password: "existing-password-hash",
    name: "Existing Admin",
  };
  const { client, calls, database } =
    createMockAdminClient({
      existing,
    });

  const result = await bootstrapAdmin(
    client,
    validConfig(),
  );

  assert.equal(result.status, "skipped");
  assert.equal(calls.transaction, 1);
  assert.equal(calls.lock, 1);
  assert.equal(calls.findFirst, 1);
  assert.deepEqual(calls.findFirstResults, [
    {
      id: existing.id,
      email: existing.email,
    },
  ]);
  assert.equal(calls.create, 0);
  assert.equal(calls.update, 0);
  assert.equal(calls.delete, 0);
  assert.equal(calls.createData, undefined);
  assert.deepEqual(database.admins, [existing]);
});

test("bootstrap refuses to create a second different administrator", async () => {
  const existing = {
    id: 7,
    email: "other-admin@example.com",
    password: "existing-password-hash",
    name: "Other Admin",
  };
  const { client, calls, database } =
    createMockAdminClient({
      existing,
    });

  const result = await bootstrapAdmin(
    client,
    validConfig(),
  );

  assert.equal(result.status, "conflict");
  assert.equal(calls.transaction, 1);
  assert.equal(calls.lock, 1);
  assert.equal(calls.findFirst, 1);
  assert.deepEqual(calls.findFirstResults, [
    {
      id: existing.id,
      email: existing.email,
    },
  ]);
  assert.equal(calls.create, 0);
  assert.equal(calls.update, 0);
  assert.equal(calls.delete, 0);
  assert.deepEqual(database.admins, [existing]);
});

test("simultaneous bootstrap attempts create exactly one administrator", async () => {
  const database = createMockDatabase();

  let markFirstLockAcquired!: () => void;
  const firstLockAcquired = new Promise<void>(
    (resolve) => {
      markFirstLockAcquired = resolve;
    },
  );

  const first = createMockAdminClient({
    database,
    label: "first",
    onLockAcquired: markFirstLockAcquired,
  });
  const second = createMockAdminClient({
    database,
    label: "second",
  });

  const firstConfig = validConfig({
    email: "first-admin@example.com",
    name: "First Admin",
  });
  const secondConfig = validConfig({
    email: "second-admin@example.com",
    name: "Second Admin",
  });

  const firstAttempt = bootstrapAdmin(
    first.client,
    firstConfig,
  );

  await firstLockAcquired;

  const secondAttempt = bootstrapAdmin(
    second.client,
    secondConfig,
  );

  const [firstResult, secondResult] =
    await Promise.all([
      firstAttempt,
      secondAttempt,
    ]);

  assert.equal(firstResult.status, "created");
  assert.equal(secondResult.status, "conflict");
  assert.equal(
    secondResult.message.includes(
      "refusing to create",
    ),
    true,
  );

  assert.equal(database.admins.length, 1);
  assert.equal(
    database.admins[0].email,
    firstConfig.email,
  );
  assert.equal(
    database.admins[0].name,
    firstConfig.name,
  );
  assert.notEqual(
    database.admins[0].password,
    firstConfig.password,
  );
  assert.equal(
    await bcrypt.compare(
      firstConfig.password,
      database.admins[0].password,
    ),
    true,
  );

  assert.equal(first.calls.findFirst, 1);
  assert.equal(first.calls.create, 1);
  assert.deepEqual(first.calls.findFirstResults, [
    null,
  ]);
  assert.equal(second.calls.findFirst, 1);
  assert.equal(second.calls.create, 0);
  assert.deepEqual(second.calls.findFirstResults, [
    {
      id: database.admins[0].id,
      email: firstConfig.email,
    },
  ]);
  assert.equal(
    first.calls.update + second.calls.update,
    0,
  );
  assert.equal(
    first.calls.delete + second.calls.delete,
    0,
  );
  assert.equal(database.lockAcquisitions, 2);
  assert.equal(database.lockReleases, 2);

  const firstCreateIndex =
    database.operationLog.indexOf("first:create");
  const firstCommitIndex =
    database.operationLog.indexOf("first:commit");
  const secondFindFirstIndex =
    database.operationLog.indexOf("second:findFirst");
  const secondLockIndex =
    database.operationLog.indexOf(
      "second:lock-acquired",
    );
  const firstUnlockIndex =
    database.operationLog.indexOf("first:unlock");

  assert.ok(firstCreateIndex >= 0);
  assert.ok(firstCommitIndex > firstCreateIndex);
  assert.ok(
    secondFindFirstIndex > firstCommitIndex,
  );
  assert.ok(
    secondLockIndex > firstUnlockIndex,
  );
});

test("simultaneous bootstrap attempts leave an existing administrator unchanged", async () => {
  const existing = {
    id: 7,
    email: "owner@example.com",
    password: "existing-password-hash",
    name: "Existing Owner",
  };
  const database = createMockDatabase([existing]);

  const first = createMockAdminClient({
    database,
    label: "first",
  });
  const second = createMockAdminClient({
    database,
    label: "second",
  });

  const results = await Promise.all([
    bootstrapAdmin(
      first.client,
      validConfig({
        email: "first-admin@example.com",
        name: "First Admin",
      }),
    ),
    bootstrapAdmin(
      second.client,
      validConfig({
        email: "second-admin@example.com",
        name: "Second Admin",
      }),
    ),
  ]);

  assert.deepEqual(
    results.map((result) => result.status),
    ["conflict", "conflict"],
  );
  assert.deepEqual(database.admins, [existing]);
  assert.deepEqual(first.calls.findFirstResults, [
    {
      id: existing.id,
      email: existing.email,
    },
  ]);
  assert.deepEqual(second.calls.findFirstResults, [
    {
      id: existing.id,
      email: existing.email,
    },
  ]);
  assert.equal(
    first.calls.create + second.calls.create,
    0,
  );
  assert.equal(
    first.calls.update + second.calls.update,
    0,
  );
  assert.equal(
    first.calls.delete + second.calls.delete,
    0,
  );
  assert.equal(database.lockAcquisitions, 2);
  assert.equal(database.lockReleases, 2);
});

test("unique-constraint race is reported without overwriting", async () => {
  const { client, calls, database } =
    createMockAdminClient({
      createError: {
        code: "P2002",
      },
    });

  const result = await bootstrapAdmin(
    client,
    validConfig(),
  );

  assert.equal(result.status, "skipped");
  assert.equal(calls.findFirst, 1);
  assert.deepEqual(calls.findFirstResults, [null]);
  assert.equal(calls.create, 1);
  assert.equal(calls.update, 0);
  assert.equal(calls.delete, 0);
  assert.equal(database.admins.length, 0);
  assert.equal(calls.lockReleases, 1);
  assert.equal(
    calls.operations.includes("rollback"),
    true,
  );
});

test("transaction failure rolls back creation and releases the lock", async () => {
  const database = createMockDatabase();
  const failure = new Error(
    "simulated transaction failure",
  );

  const failing = createMockAdminClient({
    database,
    label: "failing",
    afterCreateError: failure,
  });

  await assert.rejects(
    () =>
      bootstrapAdmin(
        failing.client,
        validConfig({
          email: "failed-admin@example.com",
        }),
      ),
    (error: unknown) => {
      assert.equal(error, failure);
      return true;
    },
  );

  assert.equal(failing.calls.create, 1);
  assert.equal(failing.calls.lock, 1);
  assert.equal(failing.calls.lockReleases, 1);
  assert.deepEqual(failing.calls.findFirstResults, [
    null,
  ]);
  assert.equal(database.admins.length, 0);
  assert.equal(
    failing.calls.operations.includes("rollback"),
    true,
  );

  const retry = createMockAdminClient({
    database,
    label: "retry",
  });

  const retryResult = await bootstrapAdmin(
    retry.client,
    validConfig({
      email: "retry-admin@example.com",
      name: "Retry Admin",
    }),
  );

  assert.equal(retryResult.status, "created");
  assert.equal(retry.calls.findFirst, 1);
  assert.deepEqual(retry.calls.findFirstResults, [
    null,
  ]);
  assert.equal(retry.calls.create, 1);
  assert.equal(database.admins.length, 1);
  assert.equal(
    database.admins[0].email,
    "retry-admin@example.com",
  );
  assert.equal(database.lockAcquisitions, 2);
  assert.equal(database.lockReleases, 2);
});

test("failed competing transaction rolls back before the next attempt creates", async () => {
  const database = createMockDatabase();
  const failure = new Error(
    "simulated competing transaction failure",
  );

  let markFailingLockAcquired!: () => void;
  const failingLockAcquired = new Promise<void>(
    (resolve) => {
      markFailingLockAcquired = resolve;
    },
  );

  const failing = createMockAdminClient({
    database,
    label: "failing",
    afterCreateError: failure,
    onLockAcquired: markFailingLockAcquired,
  });
  const succeeding = createMockAdminClient({
    database,
    label: "succeeding",
  });

  const failingConfig = validConfig({
    email: "failed-competitor@example.com",
    name: "Failed Competitor",
  });
  const succeedingConfig = validConfig({
    email: "successful-competitor@example.com",
    name: "Successful Competitor",
  });

  const failingAttempt = bootstrapAdmin(
    failing.client,
    failingConfig,
  );

  await failingLockAcquired;

  const succeedingAttempt = bootstrapAdmin(
    succeeding.client,
    succeedingConfig,
  );

  await assert.rejects(
    failingAttempt,
    (error: unknown) => {
      assert.equal(error, failure);
      return true;
    },
  );

  const succeedingResult =
    await succeedingAttempt;

  assert.equal(
    succeedingResult.status,
    "created",
  );
  assert.equal(database.admins.length, 1);
  assert.equal(
    database.admins[0].email,
    succeedingConfig.email,
  );
  assert.equal(
    database.admins[0].name,
    succeedingConfig.name,
  );
  assert.notEqual(
    database.admins[0].password,
    succeedingConfig.password,
  );
  assert.equal(
    await bcrypt.compare(
      succeedingConfig.password,
      database.admins[0].password,
    ),
    true,
  );

  assert.equal(failing.calls.create, 1);
  assert.equal(
    failing.calls.operations.includes("rollback"),
    true,
  );
  assert.equal(succeeding.calls.findFirst, 1);
  assert.deepEqual(
    succeeding.calls.findFirstResults,
    [null],
  );
  assert.equal(succeeding.calls.create, 1);
  assert.equal(database.lockAcquisitions, 2);
  assert.equal(database.lockReleases, 2);

  const failingRollbackIndex =
    database.operationLog.indexOf(
      "failing:rollback",
    );
  const succeedingLockIndex =
    database.operationLog.indexOf(
      "succeeding:lock-acquired",
    );
  const succeedingFindFirstIndex =
    database.operationLog.indexOf(
      "succeeding:findFirst",
    );
  const succeedingCreateIndex =
    database.operationLog.indexOf(
      "succeeding:create",
    );

  assert.ok(failingRollbackIndex >= 0);
  assert.ok(
    succeedingLockIndex > failingRollbackIndex,
  );
  assert.ok(
    succeedingFindFirstIndex > succeedingLockIndex,
  );
  assert.ok(
    succeedingCreateIndex > succeedingFindFirstIndex,
  );
});

test("bootstrap errors do not expose the password", () => {
  assert.throws(
    () =>
      resolveAdminBootstrapConfig({
        ADMIN_EMAIL: "admin@example.com",
        ADMIN_PASSWORD: "short",
      }),
    (error: unknown) => {
      assert.ok(
        error instanceof AdminBootstrapConfigError,
      );
      assert.equal(
        error.message.includes("short"),
        false,
      );
      return true;
    },
  );
});

test("missing DATABASE_URL fails safely", () => {
  const previousDatabaseUrl =
    process.env.DATABASE_URL;

  delete process.env.DATABASE_URL;

  try {
    assert.throws(
      () => getRequiredDatabaseUrl(),
      (error: unknown) => {
        assert.ok(
          error instanceof EnvironmentConfigError,
        );
        assert.match(
          error.message,
          /DATABASE_URL is required/,
        );
        assert.match(
          error.message,
          /deployment environment/,
        );
        assert.match(
          error.message,
          /packages\/db\/\.env/,
        );
        return true;
      },
    );
  } finally {
    if (previousDatabaseUrl !== undefined) {
      process.env.DATABASE_URL =
        previousDatabaseUrl;
    }
  }
});

test("deployment environment values take precedence over .env values", () => {
  const previousDatabaseUrl =
    process.env.DATABASE_URL;
  const deploymentDatabaseUrl =
    "postgresql://env-precedence.invalid/spxcel";

  process.env.DATABASE_URL =
    deploymentDatabaseUrl;

  try {
    loadEnv();

    assert.equal(
      process.env.DATABASE_URL,
      deploymentDatabaseUrl,
    );
    assert.equal(
      getRequiredDatabaseUrl(),
      deploymentDatabaseUrl,
    );
  } finally {
    if (previousDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL =
        previousDatabaseUrl;
    }
  }
});

test("source and compiled module layouts resolve the database .env", () => {
  const packageDirectory = resolve(
    __dirname,
    "..",
  );
  const expectedEnvPath = resolve(
    packageDirectory,
    ".env",
  );

  assert.equal(
    resolvePackageEnvPath(
      resolve(packageDirectory, "prisma"),
    ),
    expectedEnvPath,
  );
  assert.equal(
    resolvePackageEnvPath(
      resolve(
        packageDirectory,
        "dist",
        "prisma",
      ),
    ),
    expectedEnvPath,
  );
});

test("package .env wins and cwd .env is the fallback", () => {
  const fixtureRoot = mkdtempSync(
    resolve(tmpdir(), "spxcel-env-"),
  );

  try {
    const packageDirectory = resolve(
      fixtureRoot,
      "db",
    );
    const sourceModuleDirectory = resolve(
      packageDirectory,
      "prisma",
    );
    const compiledModuleDirectory = resolve(
      packageDirectory,
      "dist",
      "prisma",
    );
    const cwdDirectory = resolve(
      fixtureRoot,
      "cwd",
    );

    mkdirSync(sourceModuleDirectory, {
      recursive: true,
    });
    mkdirSync(compiledModuleDirectory, {
      recursive: true,
    });
    mkdirSync(cwdDirectory, {
      recursive: true,
    });

    writeFileSync(
      resolve(packageDirectory, "package.json"),
      "{}\n",
    );
    writeFileSync(
      resolve(packageDirectory, ".env"),
      "SPXCEL_ENV_SOURCE=package\n",
    );
    writeFileSync(
      resolve(cwdDirectory, ".env"),
      "SPXCEL_ENV_SOURCE=cwd\n",
    );

    const packageEnvPath = resolve(
      packageDirectory,
      ".env",
    );
    const cwdEnvPath = resolve(
      cwdDirectory,
      ".env",
    );

    assert.equal(
      resolveEnvPath(
        sourceModuleDirectory,
        cwdDirectory,
      ),
      packageEnvPath,
    );
    assert.equal(
      resolveEnvPath(
        compiledModuleDirectory,
        cwdDirectory,
      ),
      packageEnvPath,
    );

    rmSync(packageEnvPath);

    assert.equal(
      resolveEnvPath(
        sourceModuleDirectory,
        cwdDirectory,
      ),
      cwdEnvPath,
    );
    assert.equal(
      resolveEnvPath(
        compiledModuleDirectory,
        cwdDirectory,
      ),
      cwdEnvPath,
    );
  } finally {
    rmSync(fixtureRoot, {
      recursive: true,
      force: true,
    });
  }
});
