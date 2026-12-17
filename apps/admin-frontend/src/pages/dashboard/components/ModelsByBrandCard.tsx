import { useMemo } from "react";
import { ArrowRight, Building2 } from "lucide-react";
import { Link } from "react-router-dom";

import type { Brand } from "@/api/brands";
import { Card, Skeleton } from "@/components/ui";

import DashboardEmptyState from "./DashboardEmptyState";
import DashboardLink from "./DashboardLink";
import SectionError from "./SectionError";

type ModelsByBrandCardProps = {
  brands: Brand[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  retrying: boolean;
  className?: string;
};

function modelLabel(count: number) {
  return `${count} ${count === 1 ? "model" : "models"}`;
}

export default function ModelsByBrandCard({
  brands,
  loading,
  error,
  onRetry,
  retrying,
  className,
}: ModelsByBrandCardProps) {
  const topBrands = useMemo(
    () =>
      [...brands]
        .sort(
          (a, b) =>
            b.modelCount - a.modelCount ||
            a.name.localeCompare(b.name),
        )
        .slice(0, 6),
    [brands],
  );

  const largestCount = topBrands.reduce(
    (largest, brand) =>
      Math.max(largest, brand.modelCount),
    0,
  );

  return (
    <Card
      className={className}
      title="Models by brand"
      description="The six brands with the most phone models in your catalog."
      actions={
        <DashboardLink
          to="/admin/products/phones"
          variant="ghost"
          size="sm"
          rightIcon={<ArrowRight size={14} />}
        >
          All brands
        </DashboardLink>
      }
    >
      {loading ? (
        <div
          aria-busy="true"
          className="space-y-1"
        >
          <span className="sr-only">
            Loading models by brand…
          </span>

          {Array.from({ length: 5 }).map(
            (_, index) => (
              <Skeleton
                key={index}
                className="h-14 w-full"
              />
            ),
          )}
        </div>
      ) : error ? (
        <SectionError
          title="Brand totals unavailable"
          description={error}
          onRetry={onRetry}
          retrying={retrying}
        />
      ) : topBrands.length === 0 ? (
        <DashboardEmptyState
          icon={Building2}
          title="No brands yet"
          description="Add your first brand to start building the phone catalog."
          action={
            <DashboardLink
              to="/admin/products/phones?new=1"
              size="sm"
            >
              Add first brand
            </DashboardLink>
          }
        />
      ) : (
        <div className="divide-y divide-line">
          {topBrands.map((brand) => {
            const share =
              largestCount > 0
                ? (brand.modelCount / largestCount) *
                  100
                : 0;

            return (
              <Link
                key={brand.id}
                to={`/admin/products/phones/models?brand=${brand.id}`}
                className="group flex w-full items-center gap-3 rounded-xl px-3 py-3.5 text-left transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-xs font-semibold text-brand-700"
                >
                  {brand.name
                    .charAt(0)
                    .toUpperCase() || "?"}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-3">
                    <span className="truncate text-sm font-medium text-ink-soft">
                      {brand.name}
                    </span>

                    <span className="shrink-0 text-xs font-medium tabular-nums text-subtle">
                      {modelLabel(brand.modelCount)}
                    </span>
                  </span>

                  <span
                    aria-hidden="true"
                    className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-surface-strong"
                  >
                    <span
                      className="h-full rounded-full bg-brand-500 motion-safe:transition-[width] motion-safe:duration-500 motion-safe:ease-out"
                      style={{ width: `${share}%` }}
                    />
                  </span>
                </span>

                <ArrowRight
                  size={14}
                  aria-hidden="true"
                  className="shrink-0 text-subtle transition duration-150 group-hover:translate-x-0.5 group-hover:text-brand-600"
                />
              </Link>
            );
          })}
        </div>
      )}
    </Card>
  );
}
