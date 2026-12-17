import {
  Building2,
  Images,
  Plus,
  RefreshCw,
  Smartphone,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useBrands } from "@/hooks/useBrands";
import { useModels } from "@/hooks/useModels";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  ErrorState,
  PageHeader,
} from "@/components/ui";

import CatalogHealthCard from "./components/CatalogHealthCard";
import DashboardLink from "./components/DashboardLink";
import KpiCard from "./components/KpiCard";
import ModelsByBrandCard from "./components/ModelsByBrandCard";
import RecentlyUpdatedCard from "./components/RecentlyUpdatedCard";

/*
 * Both list endpoints currently return complete, unpaginated collections.
 * The totals below intentionally use array length and hasCardImage /
 * hasSpecifications flags. If pagination is introduced, these calculations
 * must switch to server-provided totals.
 */

function formatUpdatedTime(timestamp: number) {
  if (!timestamp) {
    return null;
  }

  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

export default function Dashboard() {
  const { user } = useAuth();

  const brandsQuery = useBrands();
  const modelsQuery = useModels();

  const brands = brandsQuery.data ?? [];
  const models = modelsQuery.data ?? [];

  const brandsUnavailable =
    brandsQuery.isError &&
    brandsQuery.data === undefined;

  const modelsUnavailable =
    modelsQuery.isError &&
    modelsQuery.data === undefined;

  const bothUnavailable =
    brandsUnavailable && modelsUnavailable;

  const loading =
    brandsQuery.isLoading || modelsQuery.isLoading;

  const refreshing =
    (brandsQuery.isFetching ||
      modelsQuery.isFetching) &&
    !loading;

  const hasStaleData =
    (brandsQuery.isError &&
      brandsQuery.data !== undefined) ||
    (modelsQuery.isError &&
      modelsQuery.data !== undefined);

  const brandsErrorMessage = getApiErrorMessage(
    brandsQuery.error,
    "Brand data could not be loaded.",
  );

  const modelsErrorMessage = getApiErrorMessage(
    modelsQuery.error,
    "Phone model data could not be loaded.",
  );

  const lastUpdatedAt = Math.max(
    brandsQuery.dataUpdatedAt || 0,
    modelsQuery.dataUpdatedAt || 0,
  );

  const updatedTime = formatUpdatedTime(lastUpdatedAt);

  const adminName = user?.name?.trim();

  const title = adminName
    ? `Welcome back, ${adminName}`
    : "Dashboard";

  const description = user?.email
    ? `Signed in as ${user.email}. Monitor catalog coverage and the content that still needs attention.`
    : "Monitor catalog coverage and the content that still needs attention.";

  const imageCount = models.filter(
    (model) => model.hasCardImage,
  ).length;

  const missingImageCount =
    models.length - imageCount;

  const imageCoverage =
    models.length > 0
      ? Math.floor((imageCount / models.length) * 100)
      : 0;

  const statusText = loading
    ? "Loading catalog data…"
    : refreshing
      ? "Updating catalog data…"
      : brandsUnavailable || modelsUnavailable
        ? "Some catalog data could not be loaded."
        : hasStaleData
          ? "Some catalog data could not refresh. Showing the last loaded values."
          : updatedTime
            ? `Catalog updated at ${updatedTime}`
            : "Catalog data is ready.";

  const statusDotClass = loading || refreshing
    ? "bg-brand-500"
    : brandsUnavailable || modelsUnavailable
      ? "bg-negative-600"
      : hasStaleData
        ? "bg-caution-600"
        : "bg-positive-600";

  const retryBrands = () => {
    void brandsQuery.refetch();
  };

  const retryModels = () => {
    void modelsQuery.refetch();
  };

  const refreshAll = () => {
    void Promise.allSettled([
      brandsQuery.refetch(),
      modelsQuery.refetch(),
    ]);
  };

  const combinedError = Array.from(
    new Set(
      [brandsErrorMessage, modelsErrorMessage].filter(
        Boolean,
      ),
    ),
  ).join("\n");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace overview"
        title={title}
        description={description}
        actions={
          <>
            <DashboardLink
              to="/admin/products/phones"
              variant="secondary"
              leftIcon={<Building2 size={16} />}
            >
              Manage brands
            </DashboardLink>

            <DashboardLink
              to="/admin/products/phones/models?new=1"
              leftIcon={<Plus size={16} />}
            >
              New model
            </DashboardLink>
          </>
        }
      />

      <div className="-mt-3 flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="flex items-center gap-2 text-xs text-subtle"
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusDotClass} ${
              loading || refreshing
                ? "motion-safe:animate-pulse"
                : ""
            }`}
          />

          <span>{statusText}</span>
        </div>

        <button
          type="button"
          onClick={refreshAll}
          disabled={loading || refreshing}
          aria-label="Refresh dashboard data"
          aria-busy={refreshing || undefined}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-subtle shadow-sm transition-colors duration-150 hover:bg-surface-muted hover:text-ink disabled:pointer-events-none disabled:opacity-60"
        >
          <RefreshCw
            size={13}
            aria-hidden="true"
            className={
              refreshing
                ? "motion-safe:animate-spin"
                : undefined
            }
          />

          {refreshing ? "Refreshing" : "Refresh"}
        </button>
      </div>

      {bothUnavailable ? (
        <ErrorState
          title="Could not load the dashboard"
          description={combinedError}
          onRetry={refreshAll}
          retrying={refreshing}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <KpiCard
              label="Total brands"
              value={brands.length.toLocaleString()}
              caption={
                brands.length === 0
                  ? "Add your first brand to get started"
                  : "Manufacturers in the catalog"
              }
              to="/admin/products/phones"
              icon={Building2}
              tone="brand"
              loading={brandsQuery.isLoading}
              unavailable={brandsUnavailable}
            />

            <KpiCard
              label="Total phone models"
              value={models.length.toLocaleString()}
              caption={
                models.length === 0
                  ? "Create your first phone model"
                  : "Models across every brand"
              }
              to="/admin/products/phones/models"
              icon={Smartphone}
              tone="sky"
              loading={modelsQuery.isLoading}
              unavailable={modelsUnavailable}
            />

            <KpiCard
              label="Card images ready"
              value={imageCount.toLocaleString()}
              caption={
                models.length === 0
                  ? "No phone models to assess"
                  : `${missingImageCount.toLocaleString()} missing · ${imageCoverage}% coverage`
              }
              to="/admin/products/phones/images"
              icon={Images}
              tone="emerald"
              loading={modelsQuery.isLoading}
              unavailable={modelsUnavailable}
              progress={
                models.length > 0
                  ? {
                      value: imageCoverage,
                      label: `Card image coverage: ${imageCoverage}%`,
                    }
                  : undefined
              }
            />
          </div>

          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
            <ModelsByBrandCard
              brands={brands}
              loading={brandsQuery.isLoading}
              error={
                brandsUnavailable
                  ? brandsErrorMessage
                  : null
              }
              onRetry={retryBrands}
              retrying={brandsQuery.isFetching}
            />

            <CatalogHealthCard
              models={models}
              loading={modelsQuery.isLoading}
              error={
                modelsUnavailable
                  ? modelsErrorMessage
                  : null
              }
              onRetry={retryModels}
              retrying={modelsQuery.isFetching}
            />
          </div>

          <RecentlyUpdatedCard
            models={models}
            loading={modelsQuery.isLoading}
            error={
              modelsUnavailable
                ? modelsErrorMessage
                : null
            }
            onRetry={retryModels}
            retrying={modelsQuery.isFetching}
          />
        </>
      )}
    </div>
  );
}
