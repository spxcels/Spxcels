import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  FileCheck2,
  ImageIcon,
  Smartphone,
} from "lucide-react";
import { Link } from "react-router-dom";

import type { PhoneModel } from "@/api/models";
import { Card, Skeleton } from "@/components/ui";

import DashboardEmptyState from "./DashboardEmptyState";
import DashboardLink from "./DashboardLink";
import ProgressBar from "./ProgressBar";
import SectionError from "./SectionError";

type CatalogHealthCardProps = {
  models: PhoneModel[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  retrying: boolean;
  className?: string;
};

type HealthRowProps = {
  to: string;
  icon: LucideIcon;
  title: string;
  coverage: number;
  missing: number;
  missingText: string;
  actionLabel: string;
};

function HealthRow({
  to,
  icon: Icon,
  title,
  coverage,
  missing,
  missingText,
  actionLabel,
}: HealthRowProps) {
  return (
    <Link
      to={to}
      aria-label={`${title}: ${coverage}% coverage. ${missingText}. ${actionLabel}.`}
      className="group block rounded-xl border border-line bg-surface-muted/60 p-4 transition-colors duration-150 hover:border-line-strong hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600"
          >
            <Icon size={17} />
          </span>

          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">
              {title}
            </p>

            <p className="mt-0.5 text-xs leading-5 text-subtle">
              {missing === 0
                ? "Complete — every model is covered."
                : missingText}
            </p>
          </div>
        </div>

        <span className="shrink-0 text-right">
          <span className="block text-lg font-semibold tabular-nums tracking-tight text-ink">
            {coverage}%
          </span>

          <span className="block text-[11px] font-medium text-subtle">
            coverage
          </span>
        </span>
      </div>

      <ProgressBar
        value={coverage}
        label={`${title} coverage`}
        className="mt-4 h-2"
        tone={missing === 0 ? "positive" : "brand"}
      />

      <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 group-hover:text-brand-700">
        {actionLabel}
        <ArrowRight
          size={13}
          aria-hidden="true"
          className="transition duration-150 group-hover:translate-x-0.5"
        />
      </span>
    </Link>
  );
}

export default function CatalogHealthCard({
  models,
  loading,
  error,
  onRetry,
  retrying,
  className,
}: CatalogHealthCardProps) {
  const imageCount = models.filter(
    (model) => model.hasCardImage,
  ).length;

  const specificationCount = models.filter(
    (model) => model.hasSpecifications,
  ).length;

  const missingImages = models.length - imageCount;
  const missingSpecs =
    models.length - specificationCount;

  const imageCoverage =
    models.length > 0
      ? Math.floor((imageCount / models.length) * 100)
      : 0;

  const specificationCoverage =
    models.length > 0
      ? Math.floor(
          (specificationCount / models.length) * 100,
        )
      : 0;

  return (
    <Card
      className={className}
      title="Catalog health"
      description="Content readiness across your phone models."
    >
      {loading ? (
        <div
          aria-busy="true"
          className="space-y-4"
        >
          <span className="sr-only">
            Loading catalog health…
          </span>

          <Skeleton className="h-[132px] w-full rounded-xl" />
          <Skeleton className="h-[132px] w-full rounded-xl" />
        </div>
      ) : error ? (
        <SectionError
          title="Catalog health unavailable"
          description={error}
          onRetry={onRetry}
          retrying={retrying}
        />
      ) : models.length === 0 ? (
        <DashboardEmptyState
          icon={Smartphone}
          title="No models to assess"
          description="Add a phone model to start tracking card image and specification coverage."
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
        <>
          <div className="space-y-4">
            <HealthRow
              to="/admin/products/phones/images"
              icon={ImageIcon}
              title="Card images"
              coverage={imageCoverage}
              missing={missingImages}
              missingText={`${missingImages} ${
                missingImages === 1
                  ? "model needs"
                  : "models need"
              } a card image.`}
              actionLabel="Review card images"
            />

            <HealthRow
              to="/admin/products/phones/models"
              icon={FileCheck2}
              title="Specifications"
              coverage={specificationCoverage}
              missing={missingSpecs}
              missingText={`${missingSpecs} ${
                missingSpecs === 1
                  ? "model needs"
                  : "models need"
              } saved specifications.`}
              actionLabel="Review phone models"
            />
          </div>

          <p className="mt-4 border-t border-line pt-4 text-xs leading-5 text-subtle">
            Based on {models.length.toLocaleString()}{" "}
            {models.length === 1 ? "phone model" : "phone models"}{" "}
            in the catalog.
          </p>
        </>
      )}
    </Card>
  );
}
