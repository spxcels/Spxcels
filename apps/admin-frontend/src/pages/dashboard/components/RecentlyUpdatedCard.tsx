import { useMemo } from "react";
import {
  ArrowRight,
  CheckCircle2,
  MinusCircle,
  Smartphone,
} from "lucide-react";
import { Link } from "react-router-dom";

import type { PhoneModel } from "@/api/models";
import { cloudinaryUrl } from "@/lib/cloudinary";
import {
  Badge,
  Card,
  Skeleton,
} from "@/components/ui";

import DashboardEmptyState from "./DashboardEmptyState";
import DashboardLink from "./DashboardLink";
import SectionError from "./SectionError";

type RecentlyUpdatedCardProps = {
  models: PhoneModel[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  retrying: boolean;
  className?: string;
};

function formatUpdatedDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatUpdatedDateTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return undefined;
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function StatusBadge({
  ready,
  label,
}: {
  ready: boolean;
  label: string;
}) {
  return (
    <Badge
      variant={ready ? "success" : "warning"}
      className="whitespace-nowrap"
    >
      {ready ? (
        <CheckCircle2 size={12} aria-hidden="true" />
      ) : (
        <MinusCircle size={12} aria-hidden="true" />
      )}
      {label} {ready ? "ready" : "missing"}
    </Badge>
  );
}

export default function RecentlyUpdatedCard({
  models,
  loading,
  error,
  onRetry,
  retrying,
  className,
}: RecentlyUpdatedCardProps) {
  const recentModels = useMemo(
    () =>
      [...models]
        .sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() -
            new Date(a.updatedAt).getTime(),
        )
        .slice(0, 5),
    [models],
  );

  return (
    <Card
      className={className}
      title="Recently updated models"
      description="The latest changes to model records, newest first."
      actions={
        <DashboardLink
          to="/admin/products/phones/models"
          variant="ghost"
          size="sm"
          rightIcon={<ArrowRight size={14} />}
        >
          View all models
        </DashboardLink>
      }
    >
      {loading ? (
        <div
          aria-busy="true"
          className="space-y-1"
        >
          <span className="sr-only">
            Loading recently updated models…
          </span>

          {Array.from({ length: 5 }).map(
            (_, index) => (
              <Skeleton
                key={index}
                className="h-16 w-full"
              />
            ),
          )}
        </div>
      ) : error ? (
        <SectionError
          title="Recent models unavailable"
          description={error}
          onRetry={onRetry}
          retrying={retrying}
        />
      ) : recentModels.length === 0 ? (
        <DashboardEmptyState
          icon={Smartphone}
          title="No model updates yet"
          description="Create a phone model to see its latest catalog updates here."
          action={
            <DashboardLink
              to="/admin/products/phones/models?new=1"
              size="sm"
            >
              New model
            </DashboardLink>
          }
        />
      ) : (
        <div className="divide-y divide-line">
          {recentModels.map((model) => {
            const image = cloudinaryUrl(model.image);

            return (
              <Link
                key={model.id}
                to={`/admin/products/phones/editor/${model.id}?brand=${model.brandId}`}
                className="group flex flex-col gap-3 rounded-xl px-3 py-3.5 transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 sm:flex-row sm:items-center sm:gap-4"
              >
                <span className="flex min-w-0 items-center gap-3 sm:flex-1">
                  {image ? (
                    <img
                      src={image}
                      alt=""
                      loading="lazy"
                      className="h-10 w-10 shrink-0 rounded-xl border border-line bg-surface-muted object-contain p-1"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"
                    >
                      <Smartphone size={17} />
                    </span>
                  )}

                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink group-hover:text-brand-700">
                      {model.name}
                    </span>

                    <span className="block truncate text-xs text-subtle">
                      {model.brand}
                    </span>
                  </span>
                </span>

                <span className="flex flex-wrap items-center gap-1.5 sm:w-[230px] sm:shrink-0">
                  <StatusBadge
                    ready={model.hasCardImage}
                    label="Image"
                  />

                  <StatusBadge
                    ready={model.hasSpecifications}
                    label="Specs"
                  />
                </span>

                <time
                  dateTime={model.updatedAt}
                  title={formatUpdatedDateTime(
                    model.updatedAt,
                  )}
                  className="text-xs tabular-nums text-subtle sm:w-[110px] sm:shrink-0 sm:text-right"
                >
                  {formatUpdatedDate(model.updatedAt)}
                </time>

                <ArrowRight
                  size={14}
                  aria-hidden="true"
                  className="hidden shrink-0 text-subtle transition duration-150 group-hover:translate-x-0.5 group-hover:text-brand-600 sm:block"
                />
              </Link>
            );
          })}
        </div>
      )}
    </Card>
  );
}
