import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Database,
  RefreshCw,
  ShieldCheck,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import {
  getDatabaseStatus,
  type DatabaseStatus,
} from "@/api/database";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  PageHeader,
  Skeleton,
} from "@/components/ui";

const checkedAtFormatter = new Intl.DateTimeFormat(
  undefined,
  {
    dateStyle: "medium",
    timeStyle: "medium",
  },
);

function formatCheckedAt(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return checkedAtFormatter.format(date);
}

type MetricProps = {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
};

function Metric({
  icon: Icon,
  label,
  children,
}: MetricProps) {
  return (
    <div className="rounded-xl border border-line bg-surface-muted p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-subtle">
        <Icon size={14} className="text-brand-600" />
        {label}
      </div>

      <div className="mt-2 min-w-0 text-sm text-ink">
        {children}
      </div>
    </div>
  );
}

type ConnectionBadgeProps = {
  loading: boolean;
  status: DatabaseStatus | null;
  error: string;
};

function ConnectionBadge({
  loading,
  status,
  error,
}: ConnectionBadgeProps) {
  if (loading && !status) {
    return (
      <Badge variant="info">
        <RefreshCw
          size={12}
          className="animate-spin"
        />
        Checking
      </Badge>
    );
  }

  if (error) {
    return (
      <Badge variant="warning">
        <AlertTriangle size={12} />
        Check failed
      </Badge>
    );
  }

  if (status?.connected) {
    return (
      <Badge variant="success">
        <CheckCircle2 size={12} />
        Connected
      </Badge>
    );
  }

  return (
    <Badge variant="danger">
      <XCircle size={12} />
      Unavailable
    </Badge>
  );
}

export default function DatabaseSettings() {
  const [status, setStatus] =
    useState<DatabaseStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestInFlight = useRef(false);

  const checkStatus = useCallback(async () => {
    if (requestInFlight.current) {
      return;
    }

    requestInFlight.current = true;
    setLoading(true);
    setError("");

    try {
      const nextStatus = await getDatabaseStatus();
      setStatus(nextStatus);
    } catch (requestError) {
      setStatus(null);
      setError(
        getApiErrorMessage(
          requestError,
          "Unable to check the database connection.",
        ),
      );
    } finally {
      requestInFlight.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Database"
        description="Read-only status for the PostgreSQL database used by SpXcel Admin. Credentials and connection details are never displayed."
        actions={
          <Button
            onClick={() => {
              void checkStatus();
            }}
            loading={loading}
            disabled={loading}
            leftIcon={<RefreshCw size={15} />}
          >
            Refresh status
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card
          title="Database connection"
          description="A lightweight query verifies that the admin backend can reach PostgreSQL."
          actions={
            <ConnectionBadge
              loading={loading}
              status={status}
              error={error}
            />
          }
        >
          {loading && !status ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({
                length: 4,
              }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-line p-4"
                >
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="mt-3 h-5 w-32" />
                </div>
              ))}
            </div>
          ) : error ? (
            <ErrorState
              title="Could not check the database"
              description={error}
              onRetry={() => {
                void checkStatus();
              }}
              retrying={loading}
            />
          ) : status ? (
            <div
              className="space-y-5"
              role="status"
              aria-live="polite"
            >
              {loading && (
                <div className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-700">
                  <RefreshCw
                    size={15}
                    className="animate-spin"
                  />
                  Checking the database connection…
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <Metric
                  icon={Database}
                  label="Database provider"
                >
                  <span className="text-base font-semibold text-ink">
                    {status.provider}
                  </span>
                </Metric>

                <Metric
                  icon={
                    status.connected
                      ? CheckCircle2
                      : XCircle
                  }
                  label="Connection status"
                >
                  <span
                    className={
                      status.connected
                        ? "inline-flex items-center gap-2 font-semibold text-emerald-700"
                        : "inline-flex items-center gap-2 font-semibold text-negative-700"
                    }
                  >
                    <span
                      className={
                        status.connected
                          ? "h-2 w-2 rounded-full bg-emerald-500"
                          : "h-2 w-2 rounded-full bg-negative-600"
                      }
                    />

                    {status.connected
                      ? "Connected"
                      : "Unavailable"}
                  </span>
                </Metric>

                <Metric
                  icon={Clock3}
                  label="Response time"
                >
                  <span className="text-base font-semibold text-ink">
                    {status.latencyMs === null
                      ? "—"
                      : `${status.latencyMs} ms`}
                  </span>
                </Metric>

                <Metric
                  icon={CalendarClock}
                  label="Last checked"
                >
                  <span className="break-words font-medium text-ink-soft">
                    {formatCheckedAt(status.checkedAt)}
                  </span>
                </Metric>
              </div>

              {status.connected ? (
                <div className="flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5">
                  <CheckCircle2
                    size={18}
                    className="mt-0.5 shrink-0 text-emerald-600"
                  />

                  <div>
                    <p className="text-sm font-semibold text-emerald-800">
                      Database connection is healthy
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-emerald-700">
                      The admin backend completed a
                      lightweight query against
                      PostgreSQL.
                    </p>
                  </div>
                </div>
              ) : (
                <div
                  role="alert"
                  className="flex gap-3 rounded-xl border border-negative-100 bg-negative-50 px-4 py-3.5"
                >
                  <XCircle
                    size={18}
                    className="mt-0.5 shrink-0 text-negative-600"
                  />

                  <div>
                    <p className="text-sm font-semibold text-negative-700">
                      Database connection is unavailable
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-negative-700/80">
                      The admin backend could not complete a
                      query against PostgreSQL. Try again
                      shortly, and contact a site
                      administrator if the problem continues.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-5 text-faint">
                  This check is read-only. Database
                  credentials and connection details are
                  never sent to this page.
                </p>

                <Button
                  variant="secondary"
                  onClick={() => {
                    void checkStatus();
                  }}
                  loading={loading}
                  disabled={loading}
                  leftIcon={<RefreshCw size={15} />}
                >
                  Refresh status
                </Button>
              </div>
            </div>
          ) : null}
        </Card>

        <div className="space-y-6">
          <Card
            title="Check details"
            bodyClassName="p-5"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Activity size={18} />
              </span>

              <div>
                <p className="text-sm font-semibold text-ink">
                  Live connectivity test
                </p>
                <p className="text-xs text-faint">
                  Runs only when requested
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-subtle">
                  Provider
                </span>
                <span className="font-medium text-ink-soft">
                  PostgreSQL
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-subtle">
                  Check method
                </span>
                <span className="font-medium text-ink-soft">
                  SELECT 1
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-subtle">
                  Access
                </span>
                <span className="font-medium text-ink-soft">
                  Read-only
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-subtle">
                  Timeout
                </span>
                <span className="font-medium text-ink-soft">
                  3 seconds
                </span>
              </div>
            </div>
          </Card>

          <Card
            title="Security"
            bodyClassName="p-5"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <ShieldCheck size={18} />
              </span>

              <div>
                <p className="text-sm font-semibold text-ink">
                  Credentials stay private
                </p>
                <p className="text-xs text-faint">
                  No configuration is exposed
                </p>
              </div>
            </div>

            <ul className="mt-5 space-y-2.5 text-xs leading-5 text-subtle">
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
                Connection details are never returned by
                the API.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
                The page cannot view or change the
                database URL.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
                Only authenticated administrators can
                run the check.
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
