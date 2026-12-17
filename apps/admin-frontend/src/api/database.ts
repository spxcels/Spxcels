import api from "./axios";

export interface DatabaseStatus {
  provider: "PostgreSQL";
  connected: boolean;
  latencyMs: number | null;
  checkedAt: string;
}

const DATABASE_STATUS_PATH =
  "/admin/settings/database/status";

function isDatabaseStatus(
  value: unknown,
): value is DatabaseStatus {
  if (
    typeof value !== "object" ||
    value === null
  ) {
    return false;
  }

  const status = value as Record<string, unknown>;

  return (
    status.provider === "PostgreSQL" &&
    typeof status.connected === "boolean" &&
    (status.latencyMs === null ||
      (typeof status.latencyMs === "number" &&
        Number.isFinite(status.latencyMs) &&
        status.latencyMs >= 0)) &&
    typeof status.checkedAt === "string"
  );
}

/**
 * The backend returns 503 when PostgreSQL is unreachable while
 * still sending the safe status payload. Treat both responses as
 * valid so the page can show the unavailable state.
 */
export async function getDatabaseStatus(): Promise<DatabaseStatus> {
  const { data } = await api.get<unknown>(
    DATABASE_STATUS_PATH,
    {
      validateStatus: (status) =>
        status === 200 || status === 503,
    },
  );

  if (!isDatabaseStatus(data)) {
    throw new Error(
      "The server returned an unexpected database status response.",
    );
  }

  return data;
}
