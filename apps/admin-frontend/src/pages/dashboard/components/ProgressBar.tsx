import clsx from "clsx";

type ProgressTone = "brand" | "positive" | "caution";

type ProgressBarProps = {
  value: number;
  label: string;
  tone?: ProgressTone;
  className?: string;
};

const toneClasses: Record<ProgressTone, string> = {
  brand: "bg-brand-500",
  positive: "bg-positive-600",
  caution: "bg-caution-600",
};

export default function ProgressBar({
  value,
  label,
  tone = "brand",
  className,
}: ProgressBarProps) {
  const safeValue = Number.isFinite(value)
    ? Math.min(100, Math.max(0, Math.round(value)))
    : 0;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safeValue}
      aria-valuetext={`${safeValue}%`}
      className={clsx(
        "overflow-hidden rounded-full bg-surface-strong",
        className,
      )}
    >
      <div
        className={clsx(
          "h-full rounded-full motion-safe:transition-[width] motion-safe:duration-500 motion-safe:ease-out",
          toneClasses[tone],
        )}
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}
