import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

import { Skeleton } from "@/components/ui";

import ProgressBar from "./ProgressBar";

type KpiTone = "brand" | "sky" | "emerald";

type KpiCardProps = {
  label: string;
  value: string;
  caption: string;
  to: string;

  icon: LucideIcon;
  tone: KpiTone;

  loading: boolean;
  unavailable: boolean;

  progress?: {
    value: number;
    label: string;
  };
};

const toneClasses: Record<
  KpiTone,
  {
    icon: string;
    iconRing: string;
  }
> = {
  brand: {
    icon: "bg-brand-50 text-brand-600",
    iconRing: "ring-brand-100",
  },
  sky: {
    icon: "bg-sky-50 text-sky-600",
    iconRing: "ring-sky-100",
  },
  emerald: {
    icon: "bg-emerald-50 text-emerald-600",
    iconRing: "ring-emerald-100",
  },
};

export default function KpiCard({
  label,
  value,
  caption,
  to,
  icon: Icon,
  tone,
  loading,
  unavailable,
  progress,
}: KpiCardProps) {
  const styles = toneClasses[tone];

  return (
    <Link
      to={to}
      aria-busy={loading || undefined}
      className="group relative flex min-h-[172px] flex-col overflow-hidden rounded-card border border-line bg-surface p-5 shadow-card transition duration-200 ease-out hover:border-line-strong hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 motion-safe:hover:-translate-y-0.5"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-subtle">
            {label}
          </p>

          <div className="mt-3">
            {loading ? (
              <Skeleton className="h-9 w-24" />
            ) : (
              <p className="text-[32px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">
                {unavailable ? "—" : value}
              </p>
            )}
          </div>
        </div>

        <span
          aria-hidden="true"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${styles.icon} ${styles.iconRing}`}
        >
          <Icon size={18} />
        </span>
      </div>

      <div className="mt-auto pt-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs leading-5 text-subtle">
            {loading
              ? "Loading catalog data…"
              : unavailable
                ? "Data unavailable"
                : caption}
          </p>

          <ArrowRight
            size={15}
            aria-hidden="true"
            className="shrink-0 text-subtle transition duration-150 group-hover:translate-x-0.5 group-hover:text-brand-600"
          />
        </div>

        {progress && !loading && !unavailable && (
          <ProgressBar
            value={progress.value}
            label={progress.label}
            className="mt-3 h-1.5"
            tone={
              progress.value >= 100
                ? "positive"
                : "brand"
            }
          />
        )}
      </div>
    </Link>
  );
}
